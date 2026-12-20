import { computeLateInterest } from "../../lib/interest";
import { reminderResultText } from "../../lib/resultText";
import { ClaudeError } from "../claude";
import type { Deps } from "../deps";
import { fail, ok, type HandlerResult } from "../http";
import { buildReminderPrompt } from "./prompt";
import { ReminderInput, ReminderOutput, type ReminderOutputT } from "./schema";

export async function handleReminder(body: unknown, ip: string, deps: Deps): Promise<HandlerResult> {
  const parsed = ReminderInput.safeParse(body);
  if (!parsed.success) return fail(400, "invalid");
  const input = parsed.data;
  if (!(await deps.verifyTurnstile(input.turnstileToken, ip))) return fail(403, "bot");
  if (!(await deps.rateLimit("ai", ip))) return fail(429, "limit");

  const today = deps.now().toISOString().slice(0, 10);
  const interest = computeLateInterest({ country: input.country, customerType: input.customerType, amount: input.amount, dueDate: input.dueDate, today });
  const prompt = buildReminderPrompt(input, interest);
  let out: ReminderOutputT;
  try {
    out = await deps.claudeJson({
      system: prompt.system,
      content: [{ type: "text", text: prompt.text }],
      schema: ReminderOutput,
      effort: "low",
    });
  } catch (err) {
    if (err instanceof ClaudeError) return fail(502, "ai");
    throw err;
  }
  const resultText = reminderResultText(out, input.lang);
  return ok({ interest, ...out, resultText, resultSig: await deps.sign(resultText) });
}
