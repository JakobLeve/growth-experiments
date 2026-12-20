import { describe, expect, it, vi } from "vitest";
import { handleReminder } from "../../src/server/reminder/handler";
import { buildReminderPrompt } from "../../src/server/reminder/prompt";
import { ClaudeError, makeClaudeJson } from "../../src/server/claude";
import { hmacHex } from "../../src/server/sign";
import { reminderResultText } from "../../src/lib/resultText";
import type { Deps } from "../../src/server/deps";

const validBody = {
  lang: "it", country: "IT", customerType: "business", amount: 2380, invoiceNumber: "12/2026",
  invoiceDate: "2026-07-30", dueDate: "2026-08-29", workDescription: "Tinteggiatura uffici", stage: "dunning", turnstileToken: "tok",
};

function deps(overrides: Partial<Deps> = {}): Deps {
  return {
    claudeJson: vi.fn(async () => ({ subject: "Sollecito", letter: "Gentile [NOME CLIENTE],\n\nTesto.", whatsapp: "Breve", explanation: "Spiega" })) as unknown as Deps["claudeJson"],
    verifyTurnstile: vi.fn(async () => true),
    rateLimit: vi.fn(async () => true),
    now: () => new Date("2026-10-10T09:00:00Z"),
    postToN8n: vi.fn(async () => true),
    capture: vi.fn(async () => undefined),
    sign: (text: string) => hmacHex("test-secret", text),
    ...overrides,
  };
}

describe("handleReminder", () => {
  it("computes interest in code and returns the letter", async () => {
    const r = await handleReminder(validBody, "1.1.1.1", deps());
    expect(r.status).toBe(200);
    const body = r.body as any;
    expect(body.interest.total).toBe(2448.48);
    expect(body.subject).toBe("Sollecito");
  });

  it("returns the canonical result text with its signature", async () => {
    const r = await handleReminder(validBody, "1.1.1.1", deps());
    const body = r.body as any;
    expect(body.resultText).toBe(reminderResultText({ subject: "Sollecito", letter: "Gentile [NOME CLIENTE],\n\nTesto.", whatsapp: "Breve" }, "it"));
    expect(body.resultSig).toBe(await hmacHex("test-secret", body.resultText));
  });

  it("rejects invalid input", async () => {
    expect((await handleReminder({ ...validBody, amount: -1 }, "ip", deps())).status).toBe(400);
    expect((await handleReminder(null, "ip", deps())).status).toBe(400);
  });

  it("rejects dates that do not exist in the calendar", async () => {
    for (const date of ["2026-02-30", "2026-13-01", "2026-00-10", "2026-04-31"]) {
      expect((await handleReminder({ ...validBody, dueDate: date }, "ip", deps())).status, date).toBe(400);
    }
    expect((await handleReminder({ ...validBody, invoiceDate: "2026-02-29" }, "ip", deps())).status).toBe(400);
    expect((await handleReminder({ ...validBody, invoiceDate: "2028-02-29" }, "ip", deps())).status).toBe(200);
  });

  it("rejects failed bot check and rate limit", async () => {
    expect((await handleReminder(validBody, "ip", deps({ verifyTurnstile: async () => false }))).status).toBe(403);
    expect((await handleReminder(validBody, "ip", deps({ rateLimit: async () => false }))).status).toBe(429);
  });

  it("maps AI errors to 502", async () => {
    const d = deps({ claudeJson: (async () => { throw new ClaudeError("refusal", "x"); }) as unknown as Deps["claudeJson"] });
    expect((await handleReminder(validBody, "ip", d)).status).toBe(502);
  });

  it("answers 502 ai when the Anthropic SDK call itself fails", async () => {
    const failing = { beta: { messages: { create: async () => { throw Object.assign(new Error("Overloaded"), { status: 529 }); } } } };
    const r = await handleReminder(validBody, "ip", deps({ claudeJson: makeClaudeJson("k", failing) }));
    expect(r).toEqual({ status: 502, body: { error: "ai" } });
  });
});

describe("buildReminderPrompt", () => {
  it("contains the computed amounts and the legal basis, not invented ones", () => {
    const p = buildReminderPrompt(validBody as any, { daysOverdue: 42, interest: 28.48, flatFee: 40, total: 2448.48, segments: [], fullyCovered: true, coveredFrom: "2026-08-30", coveredTo: "2026-10-10" });
    expect(p.text).toContain("2448.48");
    expect(p.text).toContain("D.Lgs. 9 ottobre 2002, n. 231");
    expect(p.system).toContain("Italian");
    expect(p.system).toContain("[NOME CLIENTE]");
  });

  it("limits interest claims to the covered period from the data", () => {
    const p = buildReminderPrompt(validBody as any, { daysOverdue: 21, interest: 3.01, flatFee: 40, total: 1043.01, segments: [], fullyCovered: false, coveredFrom: "2026-12-21", coveredTo: "2026-12-31" });
    const data = JSON.parse(p.text.replace(/^Data:\n/, ""));
    expect(data.interest_covered_from).toBe("2026-12-21");
    expect(data.interest_covered_to).toBe("2026-12-31");
    expect(p.system).toContain("interest_covered_from");
    expect(p.system).not.toContain("earlier days");
  });
});
