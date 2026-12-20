import { describe, expect, it, vi } from "vitest";
import { handleVerifactu, verifactuResultText } from "../../src/server/verifactu/handler";
import { buildVerifactuPrompt } from "../../src/server/verifactu/prompt";
import { verifactuFacts } from "../../src/lib/verifactu";
import { hmacHex } from "../../src/server/sign";
import type { Deps } from "../../src/server/deps";

const body = { lang: "es", entity: "selfEmployed", territory: "common", method: "office", volume: "few", turnstileToken: "tok" };
const aiOut = { isInvoice: true, missingFields: [{ field: "NIF del cliente", explanation: "Falta." }], plan: ["Paso 1", "Paso 2", "Paso 3"], summary: "Te afecta desde el 1/7/2027." };

function deps(overrides: Partial<Deps> = {}): Deps {
  return {
    claudeJson: vi.fn(async () => aiOut) as unknown as Deps["claudeJson"],
    verifyTurnstile: vi.fn(async () => true),
    rateLimit: vi.fn(async () => true),
    now: () => new Date("2026-11-23T09:00:00Z"),
    postToN8n: vi.fn(async () => true),
    capture: vi.fn(async () => undefined),
    sign: (text: string) => hmacHex("test-secret", text),
    ...overrides,
  };
}

describe("handleVerifactu", () => {
  it("returns the coded facts and drops invoice findings when no photo was sent", async () => {
    const b = (await handleVerifactu(body, "ip", deps())).body as any;
    expect(b.facts).toEqual({ applies: "grey", deadline: "2027-07-01", method: "grey", aeatApp: "enough" });
    expect(b.missingFields).toEqual([]);
    expect(b.isInvoice).toBeNull();
    expect(b.resultSig).toBe(await hmacHex("test-secret", b.resultText));
  });

  it("sends the photo and keeps the findings", async () => {
    const d = deps();
    const b = (await handleVerifactu({ ...body, image: "x".repeat(200) }, "ip", d)).body as any;
    expect(b.missingFields).toHaveLength(1);
    const call = (d.claudeJson as any).mock.calls[0][0];
    expect(call.content[0].type).toBe("image");
    expect(call.effort).toBe("medium");
    expect(b.resultText).toContain("NIF del cliente");
  });

  it("rejects bad input, bots and limits", async () => {
    expect((await handleVerifactu({ ...body, lang: "it" }, "ip", deps())).status).toBe(400);
    expect((await handleVerifactu(body, "ip", deps({ verifyTurnstile: async () => false }))).status).toBe(403);
    expect((await handleVerifactu(body, "ip", deps({ rateLimit: async () => false }))).status).toBe(429);
  });
});

describe("buildVerifactuPrompt", () => {
  it("passes the coded deadline and forbids judging named products", () => {
    const p = buildVerifactuPrompt({ ...body, softwareName: "MiFactura" } as any, verifactuFacts(body as any));
    expect(p).toContain("2027-07-01");
    expect(p).toContain("not in the BOE");
    expect(p).toContain("Never claim that a named software product");
  });

  it("formats the result text", () => {
    expect(verifactuResultText(aiOut, "es")).toContain("1. Paso 1");
  });
});
