import { describe, expect, it } from "vitest";
import { hmacHex, safeEqual } from "../../src/server/sign";

describe("hmacHex", () => {
  it("matches the published HMAC-SHA256 test value", async () => {
    expect(await hmacHex("key", "The quick brown fox jumps over the lazy dog")).toBe(
      "f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8",
    );
  });

  it("changes with the text and with the secret", async () => {
    const a = await hmacHex("secret", "Lettera\n\nTesto àèé €");
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(await hmacHex("secret", "Lettera\n\nTesto àèé €")).toBe(a);
    expect(await hmacHex("secret", "Lettera\n\nTesto àèé € ")).not.toBe(a);
    expect(await hmacHex("other", "Lettera\n\nTesto àèé €")).not.toBe(a);
  });

  it("refuses to sign without a secret", async () => {
    await expect(hmacHex("", "x")).rejects.toThrow(/RESULT_SIGNING_SECRET/);
  });
});

describe("safeEqual", () => {
  it("compares strings", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
    expect(safeEqual("", "")).toBe(true);
  });
});
