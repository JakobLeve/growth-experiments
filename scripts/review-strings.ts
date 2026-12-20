import { z } from "zod";
import { STRINGS } from "../src/i18n/strings";
import { makeClaudeJson } from "../src/server/claude";

const Review = z.strictObject({
  suggestions: z.array(z.strictObject({ key: z.string(), current: z.string(), suggested: z.string(), reason: z.string() })),
});

const call = makeClaudeJson(process.env.ANTHROPIC_API_KEY ?? "");

for (const [lang, language] of [["it", "Italian"], ["es", "Spanish (Spain)"]] as const) {
  const out = await call({
    system: `You are a native ${language} copy editor for a small web tool used by tradespeople (painters, tilers, plumbers). Check the UI strings for grammar, natural wording, consistent informal address (tu / tú) and correct trade and legal terms. Only suggest a change when something is wrong or clearly unnatural. Keep placeholders and meaning. Return only the JSON object.`,
    content: [{ type: "text", text: JSON.stringify(STRINGS[lang], null, 2) }],
    schema: Review,
    effort: "medium",
  });
  console.log(`\n=== ${lang} ===`);
  for (const s of out.suggestions) console.log(`${s.key}\n  - ${s.current}\n  + ${s.suggested}\n  (${s.reason})`);
}
