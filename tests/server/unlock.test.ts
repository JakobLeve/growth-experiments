import { describe, expect, it, vi } from "vitest";
import { handleUnlock } from "../../src/server/unlock/handler";
import { handleTrial, trialParams } from "../../src/server/trial/handler";
import type { Deps } from "../../src/server/deps";
import { hmacHex } from "../../src/server/sign";

const body = {
  email: "mario@example.it", consentMarketing: true, lang: "it", tool: "payment_reminder", country: "IT",
  trade: null, sizeBucket: "1k-5k", resultText: "Lettera", resultSig: await hmacHex("test-secret", "Lettera"),
  utmSource: "whatsapp", utmCampaign: null, distinctId: "abc", turnstileToken: "tok",
};

function deps(overrides: Partial<Deps> = {}): Deps {
  return {
    claudeJson: vi.fn() as unknown as Deps["claudeJson"],
    verifyTurnstile: vi.fn(async () => true),
    rateLimit: vi.fn(async () => true),
    now: () => new Date("2026-11-20T10:00:00Z"),
    postToN8n: vi.fn(async () => true),
    capture: vi.fn(async () => undefined),
    sign: (text: string) => hmacHex("test-secret", text),
    ...overrides,
  };
}

describe("handleUnlock", () => {
  it("forwards a valid lead with consent timestamp", async () => {
    const d = deps();
    const r = await handleUnlock(body, "ip", d);
    expect(r).toEqual({ status: 200, body: { ok: true, forwarded: true } });
    const payload = (d.postToN8n as any).mock.calls[0][0];
    expect(payload.email).toBe("mario@example.it");
    expect(payload.consentTimestamp).toBe("2026-11-20T10:00:00.000Z");
    expect(payload.resultText).toBe("Lettera");
    expect(payload).not.toHaveProperty("turnstileToken");
    expect(payload).not.toHaveProperty("resultSig");
    expect(d.verifyTurnstile).toHaveBeenCalledWith("tok", "ip");
  });

  it("rejects a missing or failed bot check before counting the rate limit", async () => {
    const d = deps({ verifyTurnstile: vi.fn(async () => false) });
    expect((await handleUnlock({ ...body, turnstileToken: "" }, "ip", d)).status).toBe(403);
    expect(d.rateLimit).not.toHaveBeenCalled();
    expect(d.postToN8n).not.toHaveBeenCalled();
  });

  it("rejects result text that the server did not sign", async () => {
    const d = deps();
    const tampered = await handleUnlock({ ...body, resultText: "Buy cheap watches at spam.example" }, "ip", d);
    expect(tampered).toEqual({ status: 400, body: { error: "invalid" } });
    const forged = await handleUnlock({ ...body, resultSig: "0".repeat(64) }, "ip", d);
    expect(forged.status).toBe(400);
    expect((await handleUnlock({ ...body, resultSig: undefined }, "ip", d)).status).toBe(400);
    expect(d.postToN8n).not.toHaveBeenCalled();
  });

  it("sends no consent timestamp without consent", async () => {
    const d = deps();
    await handleUnlock({ ...body, consentMarketing: false }, "ip", d);
    expect((d.postToN8n as any).mock.calls[0][0].consentTimestamp).toBeNull();
  });

  it("still unlocks when n8n is down", async () => {
    const r = await handleUnlock(body, "ip", deps({ postToN8n: async () => false }));
    expect(r).toEqual({ status: 200, body: { ok: true, forwarded: false } });
  });

  it("rejects bad email and rate limit", async () => {
    expect((await handleUnlock({ ...body, email: "no" }, "ip", deps())).status).toBe(400);
    expect((await handleUnlock(body, "ip", deps({ rateLimit: async () => false }))).status).toBe(429);
  });
});

describe("trialParams", () => {
  it("builds the language trial page with utm and reads the distinct id", () => {
    const p = trialParams(new URL("https://tools.jakobleve.com/go/trial?lang=es&tool=quote_check&d=abc"));
    expect(p).toEqual({
      lang: "es", tool: "quote_check", distinctId: "abc",
      target: "https://example.com/es/register?utm_source=jakob-prototype&utm_campaign=quote_check",
    });
  });

  it("falls back to english and clamps the distinct id to 100 characters", () => {
    const p = trialParams(new URL(`https://x/go/trial?lang=fr&d=${"x".repeat(500)}`));
    expect(p.target.startsWith("https://example.com/en/register")).toBe(true);
    expect(p.tool).toBe("payment_reminder");
    expect(p.distinctId).toHaveLength(100);
    expect(trialParams(new URL("https://x/go/trial")).distinctId).toBe("anonymous");
  });
});

describe("handleTrial", () => {
  const url = new URL("https://tools.jakobleve.com/go/trial?lang=it&tool=payment_reminder&d=abc");

  it("GET returns a noindex page that posts and then redirects, without capturing", async () => {
    const d = deps();
    const r = await handleTrial("GET", url, d);
    expect(r.status).toBe(200);
    expect(r.headers["content-type"]).toContain("text/html");
    expect(r.body).toContain('<html lang="it">');
    expect(r.body).toContain('<meta name="robots" content="noindex">');
    expect(r.body).toContain('<noscript><p><a href="https://example.com/it/register?utm_source=jakob-prototype&amp;utm_campaign=payment_reminder">Continua alla registrazione</a></p></noscript>');
    expect(r.body).toContain('method: "POST"');
    expect(r.body).toContain("location.replace");
    expect(d.capture).not.toHaveBeenCalled();
  });

  it("HEAD never captures either", async () => {
    const d = deps();
    expect((await handleTrial("HEAD", url, d)).status).toBe(200);
    expect(d.capture).not.toHaveBeenCalled();
  });

  it("POST captures the click once", async () => {
    const d = deps();
    const r = await handleTrial("POST", url, d);
    expect(r.status).toBe(204);
    expect(d.capture).toHaveBeenCalledTimes(1);
    expect(d.capture).toHaveBeenCalledWith("followup_clicked", "abc", { lang: "it", tool: "payment_reminder" });
  });

  it("rejects other methods", async () => {
    expect((await handleTrial("DELETE", url, deps())).status).toBe(405);
  });
});
