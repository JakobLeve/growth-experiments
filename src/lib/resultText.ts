import type { Country, Lang } from "../i18n/routes";
import { t } from "../i18n/strings";
import type { MathIssue } from "./quoteMath";
import { quoteFindings, type Finding } from "./quoteFindings";

/** Longest result text /api/unlock accepts; the server signs the capped text. */
export const RESULT_TEXT_MAX = 20_000;

export function reminderResultText(out: { subject: string; letter: string; whatsapp: string }, lang: Lang): string {
  const r = t(lang).reminder;
  return `${out.subject}\n\n${out.letter}\n\n${r.whatsappVersion}:\n${out.whatsapp}`.slice(0, RESULT_TEXT_MAX);
}

export function quoteResultText(
  result: { isQuote: boolean; score: number; findings: Finding[]; mathIssues: MathIssue[] },
  lang: Lang,
  country: Country,
): string {
  const q = t(lang).quote;
  if (!result.isQuote) return q.notQuote;
  const findings = quoteFindings(result, lang, country);
  // Plain text mail: grouped by severity, numbered across groups, one blank line per finding.
  const groups = [["high", q.sevHigh], ["medium", q.sevMedium], ["low", q.sevLow]] as const;
  let n = 0;
  const blocks = groups
    .map(([sev, head]) => {
      const items = findings.filter((f) => f.severity === sev);
      if (items.length === 0) return "";
      return `${head.toUpperCase()}\n\n${items.map((f) => `${++n}. ${f.title}\n${f.explanation}`).join("\n\n")}`;
    })
    .filter(Boolean);
  return [`${q.score}: ${result.score}/100`, ...blocks].join("\n\n\n").slice(0, RESULT_TEXT_MAX);
}
