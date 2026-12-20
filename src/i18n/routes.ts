export type Lang = "it" | "es" | "en" | "de";
export type Tool = "quote_check" | "payment_reminder" | "cigo_report" | "verifactu_check";
export const TOOLS: Tool[] = ["quote_check", "payment_reminder", "cigo_report", "verifactu_check"];
export type Country = "IT" | "ES";

/** Order of the footer language menu. */
export const LANGS: Lang[] = ["en", "de", "it", "es"];

/** Not every tool exists in every language: CIGO is Italian only, VeriFactu Spanish only (plus English). */
export const SLUGS: Record<Tool, Partial<Record<Lang, string>>> = {
  quote_check: { it: "preventivo", es: "presupuesto", en: "quote-check", de: "angebots-check" },
  payment_reminder: { it: "sollecito", es: "reclamacion", en: "payment-reminder", de: "mahnbrief" },
  cigo_report: { it: "relazione-cigo", en: "cigo-report", de: "cigo-bericht" },
  verifactu_check: { es: "verifactu", en: "verifactu-check", de: "verifactu-check" },
};

export function toolLangs(tool: Tool): Lang[] {
  return LANGS.filter((l) => SLUGS[tool][l]);
}

/** Path of a tool in a language; falls back to English when the tool has no page in that language. */
export function toolPath(tool: Tool, lang: Lang): string {
  const l = SLUGS[tool][lang] ? lang : "en";
  return `/${l}/${SLUGS[tool][l]}`;
}

export function detectLang(acceptLanguage: string | null): Lang {
  if (!acceptLanguage) return "en";
  const ranked = acceptLanguage
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { base: tag.trim().slice(0, 2).toLowerCase(), q: q ? Number(q.trim().slice(2)) : 1, index };
    })
    .sort((a, b) => b.q - a.q || a.index - b.index);
  const hit = ranked.find((r) => r.base === "it" || r.base === "es" || r.base === "de" || r.base === "en");
  return hit ? (hit.base as Lang) : "en";
}

export function defaultCountry(lang: Lang): Country {
  return lang === "es" ? "ES" : "IT";
}
