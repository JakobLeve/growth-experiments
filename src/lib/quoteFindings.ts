import type { Country, Lang } from "../i18n/routes";
import { t } from "../i18n/strings";
import { fill, formatMoney, formatNumber } from "./format";
import type { MathIssue } from "./quoteMath";
import { VAT_RATES } from "./vat";

export type Severity = "high" | "medium" | "low";
export interface Finding { checkId: string; severity: Severity; title: string; explanation: string }

const ORDER: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

export function mathIssueFinding(issue: MathIssue, lang: Lang, country: Country): Finding {
  const s = t(lang);
  const q = s.quote;
  const vars = {
    position: issue.position ?? "",
    expected: issue.expected === undefined ? "" : formatMoney(issue.expected, lang),
    actual: issue.actual === undefined ? "" : formatMoney(issue.actual, lang),
    rate: issue.rate === undefined ? "" : formatNumber(issue.rate, lang),
  };
  const arithmetic = (template: string): Finding => ({ checkId: issue.code, severity: "high", title: q.math, explanation: fill(template, vars) });
  switch (issue.code) {
    case "line_mismatch":
      return arithmetic(q.mathLine);
    case "subtotal_mismatch":
      return arithmetic(q.mathSubtotal);
    case "vat_mismatch":
      return arithmetic(q.mathVat);
    case "total_mismatch":
      return arithmetic(q.mathTotal);
    case "vat_rate_unusual":
      return {
        checkId: issue.code,
        severity: "medium",
        title: q.vatUnusualTitle,
        explanation: fill(q.vatUnusual, {
          ...vars,
          country: country === "IT" ? s.reminder.countryIT : s.reminder.countryES,
          rates: VAT_RATES[country].map((r) => formatNumber(r, lang)).join(", "),
        }),
      };
    case "vat_zero":
      return { checkId: issue.code, severity: "low", title: q.vatZeroTitle, explanation: q.vatZero };
  }
}

/** Findings from code first within each severity, then the AI findings; sorted high to low. */
export function quoteFindings(result: { findings: Finding[]; mathIssues: MathIssue[] }, lang: Lang, country: Country): Finding[] {
  return [...result.mathIssues.map((m) => mathIssueFinding(m, lang, country)), ...result.findings].sort(
    (a, b) => ORDER[a.severity] - ORDER[b.severity],
  );
}
