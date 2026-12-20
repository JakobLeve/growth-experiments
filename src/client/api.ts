export async function postJson<T>(url: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: (data as { error?: string }).error ?? "generic" };
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: "generic" };
  }
}

export function errorText(code: string, strings: { generic: string; limit: string; bot: string; invalid: string }): string {
  if (code === "limit") return strings.limit;
  if (code === "bot") return strings.bot;
  if (code === "invalid") return strings.invalid;
  return strings.generic;
}
