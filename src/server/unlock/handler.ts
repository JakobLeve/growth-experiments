import { z } from "zod";
import { RESULT_TEXT_MAX } from "../../lib/resultText";
import { SIZE_BUCKETS } from "../../lib/sizeBucket";
import type { Deps } from "../deps";
import { fail, ok, type HandlerResult } from "../http";
import { safeEqual } from "../sign";

export const UnlockInput = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  consentMarketing: z.boolean(),
  lang: z.enum(["it", "es", "en", "de"]),
  tool: z.enum(["quote_check", "payment_reminder", "cigo_report", "verifactu_check"]),
  country: z.enum(["IT", "ES"]),
  trade: z.string().trim().max(60).nullable(),
  sizeBucket: z.enum(SIZE_BUCKETS),
  resultText: z.string().max(RESULT_TEXT_MAX),
  resultSig: z.string().regex(/^[0-9a-f]{64}$/),
  utmSource: z.string().max(100).nullable(),
  utmCampaign: z.string().max(100).nullable(),
  distinctId: z.string().max(100),
  turnstileToken: z.string(),
});

export async function handleUnlock(body: unknown, ip: string, deps: Deps): Promise<HandlerResult> {
  const parsed = UnlockInput.safeParse(body);
  if (!parsed.success) return fail(400, "invalid");
  const { turnstileToken, resultSig, ...lead } = parsed.data;
  if (!(await deps.verifyTurnstile(turnstileToken, ip))) return fail(403, "bot");
  // Only text this server produced and signed may reach n8n and the email to the address given.
  if (!safeEqual(await deps.sign(lead.resultText), resultSig)) return fail(400, "invalid");
  if (!(await deps.rateLimit("unlock", ip))) return fail(429, "limit");
  const payload = { ...lead, consentTimestamp: lead.consentMarketing ? deps.now().toISOString() : null };
  const forwarded = await deps.postToN8n(payload);
  return ok({ ok: true, forwarded });
}
