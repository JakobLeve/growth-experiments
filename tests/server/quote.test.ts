import { describe, expect, it, vi } from "vitest";
import { handleQuote } from "../../src/server/quote/handler";
import { buildQuotePrompt } from "../../src/server/quote/prompt";
import { checksFor, COUNTRY_CHECKS } from "../../src/server/quote/checklists";
import type { Deps } from "../../src/server/deps";
import { hmacHex } from "../../src/server/sign";
import { STRINGS } from "../../src/i18n/strings";

const img = "A".repeat(1000);
const body = { lang: "en", country: "IT", trade: "painter", tone: "oldmaster", images: [img], turnstileToken: "tok" };

const aiAnswer = {
  isQuote: true,
  numbers: { positions: [{ description: "Painting", quantity: 100, unit: "m2", unitPrice: 10, lineTotal: 1000 }], subtotal: 1000, vatRate: 22, vatAmount: 220, total: 1300 },
  score: 140,
  findings: [{ checkId: "validity", severity: "medium", title: "No validity", explanation: "Add 30 days." }],
  trade: "painter",
  sizeBucket: "1k-5k",
};

function deps(answer: unknown = aiAnswer): Deps {
  return {
    claudeJson: vi.fn(async () => answer) as unknown as Deps["claudeJson"],
    verifyTurnstile: vi.fn(async () => true),
    rateLimit: vi.fn(async () => true),
    now: () => new Date("2026-11-20T10:00:00Z"),
    postToN8n: vi.fn(async () => true),
    capture: vi.fn(async () => undefined),
    sign: (text: string) => hmacHex("test-secret", text),
  };
}

describe("handleQuote", () => {
  it("adds arithmetic issues found in code and clamps the score", async () => {
    const r = await handleQuote(body, "ip", deps());
    expect(r.status).toBe(200);
    const out = r.body as any;
    expect(out.mathIssues.map((i: any) => i.code)).toContain("total_mismatch");
    expect(out.score).toBe(100);
  });

  it("returns the canonical result text with arithmetic findings and its signature", async () => {
    const out = (await handleQuote(body, "ip", deps())).body as any;
    expect(out.resultText.startsWith(`${STRINGS.en.quote.score}: 100/100\n\n\n${STRINGS.en.quote.sevHigh.toUpperCase()}\n\n1. ${STRINGS.en.quote.math}\n`)).toBe(true);
    expect(out.resultText).toContain("No validity\nAdd 30 days.");
    expect(out.resultSig).toBe(await hmacHex("test-secret", out.resultText));
  });

  it("forces score 0 and no arithmetic checks when the images are not a quote", async () => {
    const out = (await handleQuote(body, "ip", deps({ ...aiAnswer, isQuote: false, score: 55 }))).body as any;
    expect(out.score).toBe(0);
    expect(out.mathIssues).toEqual([]);
    expect(out.resultText).toBe(STRINGS.en.quote.notQuote);
  });

  it("sends images as jpeg blocks", async () => {
    const d = deps();
    await handleQuote(body, "ip", d);
    const req = (d.claudeJson as any).mock.calls[0][0];
    expect(req.content[0]).toEqual({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: img } });
    expect(req.effort).toBe("medium");
  });

  it("rejects too many or too large images", async () => {
    expect((await handleQuote({ ...body, images: [img, img, img, img] }, "ip", deps())).status).toBe(400);
    expect((await handleQuote({ ...body, images: ["A".repeat(2_000_001)] }, "ip", deps())).status).toBe(400);
  });
});

describe("checklists", () => {
  it("only marks items as required when a source is given", () => {
    for (const country of ["IT", "ES"] as const) {
      for (const item of COUNTRY_CHECKS[country]) {
        if (item.required) expect(item.source, item.id).toMatch(/^https?:\/\//);
      }
      expect(checksFor(country).length).toBeGreaterThanOrEqual(12);
    }
  });

  it("puts the checklist and tone into the prompt", () => {
    const p = buildQuotePrompt(body as any);
    expect(p).toContain("validity");
    expect(p).toContain("grumpy but fair old master");
    expect(p).toContain("Italy");
    expect(p).not.toContain("rewrittenQuote");
  });
});
