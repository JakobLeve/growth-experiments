import { afterEach, describe, expect, it, vi } from "vitest";
import { postToN8n } from "../../src/server/n8n";

const payload = { email: "mario@example.it", tool: "payment_reminder" };

afterEach(() => vi.restoreAllMocks());

describe("postToN8n", () => {
  it("posts once with the secret header when n8n answers", async () => {
    const f = vi.fn(async () => new Response("{}", { status: 200 }));
    expect(await postToN8n("https://n8n.example/hook", "s3cret", payload, f as unknown as typeof fetch, 0)).toBe(true);
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://n8n.example/hook");
    expect((init.headers as Record<string, string>)["x-webhook-secret"]).toBe("s3cret");
    expect(JSON.parse(init.body as string)).toEqual(payload);
  });

  it("retries once and succeeds", async () => {
    const f = vi.fn().mockResolvedValueOnce(new Response("", { status: 502 })).mockResolvedValueOnce(new Response("{}", { status: 200 }));
    expect(await postToN8n("u", "s", payload, f as unknown as typeof fetch, 0)).toBe(true);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("logs the failure without the email when the retry fails too", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const f = vi.fn(async () => new Response("", { status: 503 }));
    expect(await postToN8n("u", "s", payload, f as unknown as typeof fetch, 0)).toBe(false);
    expect(f).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledTimes(1);
    const line = String(log.mock.calls[0][0]);
    expect(JSON.parse(line)).toEqual({ event: "n8n_forward_failed", status: 503 });
    expect(line).not.toContain("mario");
  });

  it("treats network errors as failures and logs status null", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const f = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await postToN8n("u", "s", payload, f as unknown as typeof fetch, 0)).toBe(false);
    expect(f).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(log.mock.calls[0][0]))).toEqual({ event: "n8n_forward_failed", status: null });
  });
});
