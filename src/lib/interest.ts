import type { Country } from "../i18n/routes";
import { FLAT_FEE_EUR, RATES, type CustomerType, type RatePeriod } from "./rates";

export interface InterestSegment { from: string; to: string; days: number; ratePercent: number; interest: number }
export interface InterestResult {
  daysOverdue: number;
  interest: number;
  flatFee: number;
  total: number;
  segments: InterestSegment[];
  fullyCovered: boolean;
  /** First and last day for which a rate is known and interest was calculated, null when none. */
  coveredFrom: string | null;
  coveredTo: string | null;
}

const DAY = 86_400_000;
const toMs = (iso: string) => Date.parse(iso + "T00:00:00Z");
const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const round2 = (n: number) => Math.round(n * 100) / 100;

export function computeLateInterest(input: {
  country: Country;
  customerType: CustomerType;
  amount: number;
  dueDate: string;
  today: string;
  rates?: RatePeriod[];
}): InterestResult {
  const periods = input.rates ?? RATES[input.country][input.customerType];
  const start = toMs(input.dueDate) + DAY;
  const end = toMs(input.today);
  if (end < start || input.amount <= 0) {
    return { daysOverdue: 0, interest: 0, flatFee: 0, total: round2(Math.max(input.amount, 0)), segments: [], fullyCovered: true, coveredFrom: null, coveredTo: null };
  }
  const daysOverdue = Math.round((end - start) / DAY) + 1;
  const segments: InterestSegment[] = [];
  let covered = 0;
  for (const p of periods) {
    const s = Math.max(start, toMs(p.from));
    const e = Math.min(end, toMs(p.to));
    if (e < s) continue;
    const days = Math.round((e - s) / DAY) + 1;
    covered += days;
    segments.push({
      from: toIso(s),
      to: toIso(e),
      days,
      ratePercent: p.ratePercent,
      interest: round2((input.amount * p.ratePercent * days) / 100 / 365),
    });
  }
  const interest = round2(segments.reduce((sum, x) => sum + x.interest, 0));
  const flatFee = input.customerType === "business" ? FLAT_FEE_EUR[input.country] : 0;
  return {
    daysOverdue,
    interest,
    flatFee,
    total: round2(input.amount + interest + flatFee),
    segments,
    fullyCovered: covered === daysOverdue,
    coveredFrom: segments.length ? segments[0].from : null,
    coveredTo: segments.length ? segments[segments.length - 1].to : null,
  };
}
