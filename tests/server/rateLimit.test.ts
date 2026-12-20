import { describe, expect, it } from "vitest";
import { checkRateLimit, type KvLike } from "../../src/server/rateLimit";

function memoryKv(): KvLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, get: async (k) => data.get(k) ?? null, put: async (k, v) => void data.set(k, v) };
}

describe("checkRateLimit", () => {
  it("allows up to the limit per scope, ip and day", async () => {
    const kv = memoryKv();
    const now = new Date("2026-11-20T10:00:00Z");
    for (let i = 0; i < 3; i++) expect(await checkRateLimit(kv, "ai", "1.1.1.1", 3, now)).toBe(true);
    expect(await checkRateLimit(kv, "ai", "1.1.1.1", 3, now)).toBe(false);
    expect(await checkRateLimit(kv, "unlock", "1.1.1.1", 3, now)).toBe(true);
    expect(await checkRateLimit(kv, "ai", "2.2.2.2", 3, now)).toBe(true);
    expect(await checkRateLimit(kv, "ai", "1.1.1.1", 3, new Date("2026-11-21T00:00:01Z"))).toBe(true);
  });
});
