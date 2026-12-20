import { describe, expect, it } from "vitest";
import { detectLang, toolPath, toolLangs, defaultCountry, SLUGS, LANGS } from "../../src/i18n/routes";

describe("routes", () => {
  it("builds tool paths per language", () => {
    expect(toolPath("quote_check", "it")).toBe("/it/preventivo");
    expect(toolPath("payment_reminder", "es")).toBe("/es/reclamacion");
    expect(toolPath("payment_reminder", "en")).toBe("/en/payment-reminder");
  });

  it("detects language from Accept-Language with q-values", () => {
    expect(detectLang("it-IT,it;q=0.9,en;q=0.8")).toBe("it");
    expect(detectLang("de-DE,de;q=0.9,es;q=0.8,en;q=0.7")).toBe("de");
    expect(detectLang("fr-FR,es;q=0.8,en;q=0.7")).toBe("es");
    expect(detectLang("en-US,en;q=0.5,it;q=0.9")).toBe("en");
    expect(detectLang("en;q=0.5,it;q=0.9")).toBe("it");
    expect(detectLang("fr-FR")).toBe("en");
    expect(detectLang(null)).toBe("en");
  });

  it("maps language to default country", () => {
    expect(defaultCountry("es")).toBe("ES");
    expect(defaultCountry("it")).toBe("IT");
    expect(defaultCountry("en")).toBe("IT");
  });

  it("has a slug for every language of the original tools", () => {
    for (const tool of ["quote_check", "payment_reminder"] as const) {
      for (const lang of LANGS) expect(SLUGS[tool][lang]).toMatch(/^[a-z-]+$/);
    }
  });

  it("offers CIGO in Italian and English, VeriFactu in Spanish and English", () => {
    expect(toolLangs("cigo_report")).toEqual(["en", "de", "it"]);
    expect(toolLangs("verifactu_check")).toEqual(["en", "de", "es"]);
    expect(toolPath("cigo_report", "it")).toBe("/it/relazione-cigo");
    expect(toolPath("verifactu_check", "es")).toBe("/es/verifactu");
  });

  it("falls back to English when a tool has no page in that language", () => {
    expect(toolPath("cigo_report", "es")).toBe("/en/cigo-report");
    expect(toolPath("verifactu_check", "it")).toBe("/en/verifactu-check");
  });
});
