import type { Lang } from "../i18n/routes";

const locale = (lang: Lang) => (lang === "en" ? "en-GB" : lang);

export function formatMoney(n: number, lang: Lang): string {
  return new Intl.NumberFormat(locale(lang), { style: "currency", currency: "EUR", useGrouping: "always" }).format(n);
}

export function formatNumber(n: number, lang: Lang): string {
  return new Intl.NumberFormat(locale(lang), { maximumFractionDigits: 2, useGrouping: "always" }).format(n);
}

export function formatDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(locale(lang), { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(
    Date.parse(iso + "T00:00:00Z"),
  );
}

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, key: string) => (key in vars ? String(vars[key]) : m));
}

/** Month and year, e.g. "Okt. 2028"; `ym` is YYYY-MM. */
export function formatMonth(ym: string, lang: Lang): string {
  return new Intl.DateTimeFormat(locale(lang), { month: "short", year: "numeric", timeZone: "UTC" }).format(Date.parse(ym + "-01T00:00:00Z"));
}
