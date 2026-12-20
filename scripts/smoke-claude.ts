import { z } from "zod";
import { makeClaudeJson } from "../src/server/claude";

const schema = z.strictObject({
  subject: z.string(),
  letter: z.string(),
  amount: z.number().nullable(),
  stage: z.enum(["reminder", "dunning", "final"]),
});

const call = makeClaudeJson(process.env.ANTHROPIC_API_KEY ?? "");
const out = await call({
  system: "You write very short Italian payment reminders. Return only the JSON object.",
  content: [{ type: "text", text: "Invoice 12/2026 over 1.200,00 €, due 2026-10-01, stage reminder." }],
  schema,
  effort: "low",
  maxTokens: 4000,
});
console.log(JSON.stringify(out, null, 2));
