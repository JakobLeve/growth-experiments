import { checkQuoteMath } from "../../lib/quoteMath";
import { quoteResultText } from "../../lib/resultText";
import { ClaudeError } from "../claude";
import type { Deps } from "../deps";
import { fail, ok, type HandlerResult } from "../http";
import { buildQuotePrompt } from "./prompt";
import { QuoteInput, QuoteOutput, type QuoteOutputT } from "./schema";

const UI = { it: "Controlla queste immagini.", es: "Revisa estas imágenes.", en: "Review these images.", de: "Prüfe diese Bilder." } as const;

export async function handleQuote(body: unknown, ip: string, deps: Deps): Promise<HandlerResult> {
  const parsed = QuoteInput.safeParse(body);
  if (!parsed.success) return fail(400, "invalid");
  const input = parsed.data;
  if (!(await deps.verifyTurnstile(input.turnstileToken, ip))) return fail(403, "bot");
  if (!(await deps.rateLimit("ai", ip))) return fail(429, "limit");

  let out: QuoteOutputT;
  try {
    out = await deps.claudeJson({
      system: buildQuotePrompt(input),
      content: [
        ...input.images.map((data) => ({ type: "image" as const, source: { type: "base64" as const, media_type: "image/jpeg" as const, data } })),
        { type: "text" as const, text: UI[input.lang] },
      ],
      schema: QuoteOutput,
      effort: "medium",
    });
  } catch (err) {
    if (err instanceof ClaudeError) return fail(502, "ai");
    throw err;
  }
  const mathIssues = out.isQuote ? checkQuoteMath(out.numbers, input.country) : [];
  const score = out.isQuote ? Math.max(0, Math.min(100, Math.round(out.score))) : 0;
  const resultText = quoteResultText({ ...out, score, mathIssues }, input.lang, input.country);
  return ok({ ...out, score, mathIssues, resultText, resultSig: await deps.sign(resultText) });
}
