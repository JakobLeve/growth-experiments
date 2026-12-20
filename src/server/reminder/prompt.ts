import type { InterestResult } from "../../lib/interest";
import { LEGAL_BASIS } from "../../lib/rates";
import type { ReminderInputT } from "./schema";

const COUNTRY_LANGUAGE = { IT: "Italian", ES: "Spanish" } as const;
const UI_LANGUAGE = { it: "Italian", es: "Spanish", en: "English", de: "German (informal du form)" } as const;
const NAME_PLACEHOLDER = { IT: "[NOME CLIENTE]", ES: "[NOMBRE DEL CLIENTE]" } as const;
const SIGNATURE_PLACEHOLDER = { IT: "[FIRMA E DATI DELL'IMPRESA]", ES: "[FIRMA Y DATOS DE LA EMPRESA]" } as const;

export function buildReminderPrompt(input: ReminderInputT, interest: InterestResult): { system: string; text: string } {
  const c = input.country;
  const system = [
    `You write payment reminder letters for small trade businesses (painters, tilers, plumbers, electricians) in ${c === "IT" ? "Italy" : "Spain"}.`,
    `Write the letter in ${COUNTRY_LANGUAGE[c]}, in the usual business-letter form of that country.`,
    "Rules:",
    "- Use exactly the amounts, dates and legal basis given in the data. Never invent other amounts, laws, deadlines or court procedures.",
    "- Format amounts the local way (1.234,56 €) and dates as DD/MM/YYYY.",
    "- Stage reminder: friendly, assume an oversight, ask for payment within 7 days, mention interest only as a neutral note.",
    "- Stage dunning: clear and firm, state the days overdue, claim interest and, if present, the flat fee, deadline 7 days.",
    "- Stage final: formal last notice, deadline 7 days, say that legal steps will follow without payment. No other threats.",
    "- Polite throughout. No humour, no exclamation marks.",
    `- If no customer name is given, use the placeholder ${NAME_PLACEHOLDER[c]}. End with the placeholder ${SIGNATURE_PLACEHOLDER[c]}.`,
    "- Claim interest only for the covered period given in the data (interest_covered_from to interest_covered_to, split as in interest_periods) and only the interest_amount given. If interest_days_covered_fully is false, do not claim or estimate interest for any day outside that period. If interest_covered_from is null, claim no interest.",
    "- whatsapp: a short version of at most 300 characters, same tone, same total.",
    `- explanation: two sentences in ${UI_LANGUAGE[input.lang]} telling the business owner what the letter says and what the deadline is.`,
    "Return only the JSON object.",
  ].join("\n");

  const data = {
    stage: input.stage,
    customer_type: input.customerType,
    customer_name: input.customerName || null,
    invoice_number: input.invoiceNumber,
    invoice_date: input.invoiceDate,
    due_date: input.dueDate,
    work: input.workDescription,
    amount_due: input.amount,
    days_overdue: interest.daysOverdue,
    interest_amount: interest.interest,
    interest_periods: interest.segments,
    interest_days_covered_fully: interest.fullyCovered,
    interest_covered_from: interest.coveredFrom,
    interest_covered_to: interest.coveredTo,
    flat_fee: interest.flatFee,
    total_claimed: interest.total,
    legal_basis: LEGAL_BASIS[c][input.customerType],
  };
  return { system, text: `Data:\n${JSON.stringify(data, null, 2)}` };
}
