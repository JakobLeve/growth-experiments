export interface KvLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>;
}

export async function checkRateLimit(kv: KvLike, scope: "ai" | "unlock" | "weather", ip: string, limit: number, now: Date): Promise<boolean> {
  const key = `rl:${scope}:${ip}:${now.toISOString().slice(0, 10)}`;
  const count = Number((await kv.get(key)) ?? "0");
  if (count >= limit) return false;
  await kv.put(key, String(count + 1), { expirationTtl: 172_800 });
  return true;
}
