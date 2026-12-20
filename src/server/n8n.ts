/**
 * Forwards a lead to the n8n webhook, retrying once. A lead that still fails is not stored
 * anywhere (the privacy notice promises pass-through only); only the status is logged.
 */
export async function postToN8n(url: string, secret: string, payload: unknown, fetchFn: typeof fetch = fetch, retryDelayMs = 300): Promise<boolean> {
  let status: number | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0 && retryDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    try {
      const res = await fetchFn(url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-webhook-secret": secret },
        body: JSON.stringify(payload),
      });
      if (res.ok) return true;
      status = res.status;
    } catch {
      status = null;
    }
  }
  console.error(JSON.stringify({ event: "n8n_forward_failed", status }));
  return false;
}
