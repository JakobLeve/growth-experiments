import { verifactuFacts } from "../../lib/verifactu";
import { RESULT_TEXT_MAX } from "../../lib/resultText";
import { ClaudeError, type UserBlock } from "../claude";
import type { Deps } from "../deps";
import { fail, ok, type HandlerResult } from "../http";
import { buildVerifactuPrompt } from "./prompt";
import { VerifactuInput, VerifactuOutput, type VerifactuOutputT } from "./schema";

const ASK = { es: "Comprueba mi situación.", en: "Check my situation.", de: "Prüfe meine Lage." } as const;
const LABELS = {
  es: { missing: "Datos que faltan en la factura", plan: "Plan" },
  en: { missing: "Missing on the invoice", plan: "Plan" },
  de: { missing: "Fehlt auf der Rechnung", plan: "Plan" },
} as const;

export function verifactuResultText(out: VerifactuOutputT, lang: "es" | "en" | "de"): string {
  const l = LABELS[lang];
  const missing = out.missingFields.length ? `\n\n${l.missing}:\n${out.missingFields.map((m) => `- ${m.field}: ${m.explanation}`).join("\n")}` : "";
  return `${out.summary}${missing}\n\n${l.plan}:\n${out.plan.map((p, i) => `${i + 1}. ${p}`).join("\n")}`.slice(0, RESULT_TEXT_MAX);
}

export async function handleVerifactu(body: unknown, ip: string, deps: Deps): Promise<HandlerResult> {
  const parsed = VerifactuInput.safeParse(body);
  if (!parsed.success) return fail(400, "invalid");
  const input = parsed.data;
  if (!(await deps.verifyTurnstile(input.turnstileToken, ip))) return fail(403, "bot");
  if (!(await deps.rateLimit("ai", ip))) return fail(429, "limit");

  const facts = verifactuFacts(input);
  const content: UserBlock[] = [
    ...(input.image ? [{ type: "image" as const, source: { type: "base64" as const, media_type: "image/jpeg" as const, data: input.image } }] : []),
    { type: "text", text: ASK[input.lang] },
  ];
  let out: VerifactuOutputT;
  try {
    out = await deps.claudeJson({ system: buildVerifactuPrompt(input, facts), content, schema: VerifactuOutput, effort: input.image ? "medium" : "low" });
  } catch (err) {
    if (err instanceof ClaudeError) return fail(502, "ai");
    throw err;
  }
  if (!input.image) out = { ...out, isInvoice: null, missingFields: [] };
  const resultText = verifactuResultText(out, input.lang);
  return ok({ facts, ...out, resultText, resultSig: await deps.sign(resultText) });
}
