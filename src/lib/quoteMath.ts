import type { Country } from "../i18n/routes";
import { VAT_RATES } from "./vat";

export interface QuoteNumbers {
  positions: { quantity: number | null; unitPrice: number | null; lineTotal: number | null }[];
  subtotal: number | null;
  vatRate: number | null;
  vatAmount: number | null;
  total: number | null;
}

export type MathIssueCode = "line_mismatch" | "subtotal_mismatch" | "vat_mismatch" | "total_mismatch" | "vat_rate_unusual" | "vat_zero";

/** Structured so that UI and email text can be localized; position is 1-based. */
export interface MathIssue {
  code: MathIssueCode;
  position?: number;
  expected?: number;
  actual?: number;
  rate?: number;
}

const off = (a: number, b: number, tol: number) => Math.abs(a - b) > tol;
const r2 = (n: number) => Math.round(n * 100) / 100;

export function checkQuoteMath(q: QuoteNumbers, country: Country, tolerance = 0.02): MathIssue[] {
  const issues: MathIssue[] = [];
  q.positions.forEach((p, i) => {
    if (p.quantity !== null && p.unitPrice !== null && p.lineTotal !== null && off(p.quantity * p.unitPrice, p.lineTotal, tolerance)) {
      issues.push({ code: "line_mismatch", position: i + 1, expected: r2(p.quantity * p.unitPrice), actual: p.lineTotal });
    }
  });
  const lines = q.positions.map((p) => p.lineTotal);
  if (q.subtotal !== null && lines.length > 0 && lines.every((l) => l !== null)) {
    const sum = r2((lines as number[]).reduce((a, b) => a + b, 0));
    if (off(sum, q.subtotal, tolerance)) issues.push({ code: "subtotal_mismatch", expected: sum, actual: q.subtotal });
  }
  if (q.vatRate === 0) {
    issues.push({ code: "vat_zero" });
  } else if (q.vatRate !== null && !VAT_RATES[country].includes(q.vatRate)) {
    issues.push({ code: "vat_rate_unusual", rate: q.vatRate });
  }
  if (q.subtotal !== null && q.vatRate !== null && q.vatAmount !== null) {
    const expected = r2((q.subtotal * q.vatRate) / 100);
    if (off(expected, q.vatAmount, tolerance)) issues.push({ code: "vat_mismatch", rate: q.vatRate, expected, actual: q.vatAmount });
  }
  if (q.subtotal !== null && q.vatAmount !== null && q.total !== null) {
    const expected = r2(q.subtotal + q.vatAmount);
    if (off(expected, q.total, tolerance)) issues.push({ code: "total_mismatch", expected, actual: q.total });
  }
  return issues;
}
