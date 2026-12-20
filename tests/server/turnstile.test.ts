import { describe, expect, it, vi } from "vitest";
import { verifyTurnstile } from "../../src/server/turnstile";

describe("verifyTurnstile", () => {
  it("returns false for an empty token without calling Cloudflare", async () => {
    const f = vi.fn();
    expect(await verifyTurnstile("", "secret", null, f as unknown as typeof fetch)).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });

  it("returns true when Cloudflare says success", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ success: true })));
    expect(await verifyTurnstile("tok", "secret", "1.2.3.4", f as unknown as typeof fetch)).toBe(true);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect((init.body as FormData).get("remoteip")).toBe("1.2.3.4");
  });

  it("returns false when Cloudflare says no", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ success: false })));
    expect(await verifyTurnstile("tok", "secret", null, f as unknown as typeof fetch)).toBe(false);
  });

  it("returns false instead of throwing on network or JSON errors", async () => {
    const down = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await verifyTurnstile("tok", "secret", null, down as unknown as typeof fetch)).toBe(false);
    const html = vi.fn(async () => new Response("<html>bad gateway</html>"));
    expect(await verifyTurnstile("tok", "secret", null, html as unknown as typeof fetch)).toBe(false);
  });
});
