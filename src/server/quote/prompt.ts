import { checksFor } from "./checklists";
import type { QuoteInputT } from "./schema";

const COUNTRY = { IT: { name: "Italy" }, ES: { name: "Spain" } } as const;
const UI_LANGUAGE = { it: "Italian", es: "Spanish", en: "English", de: "German (informal du form)" } as const;
const TONE = {
  nice: "warm and encouraging, point out problems gently",
  honest: "direct and matter-of-fact, like a colleague, no sugar-coating",
  oldmaster: "like a grumpy but fair old master craftsman: blunt, dry humour, short sentences, never insulting, always says how to fix it",
} as const;

export function buildQuotePrompt(input: QuoteInputT): string {
  const c = COUNTRY[input.country];
  const checklist = checksFor(input.country)
    .map((item) => `- ${item.id}${item.required ? " (REQUIRED)" : ""}: ${item.label}`)
    .join("\n");
  return [
    `You review quotes (preventivo / presupuesto) of small trade businesses in ${c.name}. You see photos of one quote. Customer details may be covered with black boxes; ignore them.`,
    input.trade ? `The business says its trade is: ${input.trade}.` : "",
    "1. Decide if the images show a quote or cost estimate for trade work. If not, set isQuote to false, findings to an empty list, score to 0, sizeBucket to unknown.",
    "2. Extract the numbers exactly as printed: positions, subtotal before VAT, VAT rate in percent, VAT amount, total. Use null when a value is missing or unreadable. Never calculate or correct values yourself.",
    "3. Check the quote against this checklist. Report one finding for every item that is missing or weak, with the item id as checkId. Items marked REQUIRED are legal requirements; all other items are recommendations and must never be called mandatory.",
    checklist,
    "4. score: 0 to 100, how well the quote protects the business and convinces the customer.",
    `5. Write title and explanation of each finding in ${UI_LANGUAGE[input.lang]}. Tone: ${TONE[input.tone]}. Order findings from most to least important. Severity high only for things that can cost money or a dispute. Each explanation: what is missing, why it matters, and one concrete fix, at most three short sentences.`,
    "6. trade: the trade you recognise, in English, one or two words, or null. sizeBucket from the total: <1k, 1k-5k, 5k-20k, >20k, or unknown.",
    "Return only the JSON object.",
  ]
    .filter(Boolean)
    .join("\n");
}
