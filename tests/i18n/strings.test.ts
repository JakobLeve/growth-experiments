import { describe, expect, it } from "vitest";
import { STRINGS } from "../../src/i18n/strings";

function keys(obj: unknown, prefix = ""): string[] {
  if (typeof obj !== "object" || obj === null) return [prefix];
  return Object.entries(obj).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k)).sort();
}

describe("strings", () => {
  it("has identical keys in all languages", () => {
    expect(keys(STRINGS.it)).toEqual(keys(STRINGS.en));
    expect(keys(STRINGS.es)).toEqual(keys(STRINGS.en));
  });

  it("has no empty strings", () => {
    for (const lang of ["it", "es", "en"] as const) {
      for (const k of keys(STRINGS[lang])) {
        const value = k.split(".").reduce<any>((o, p) => o[p], STRINGS[lang]);
        expect(String(value).trim().length, `${lang}.${k}`).toBeGreaterThan(0);
      }
    }
  });

  it("states it is a demo, not a real product, in every language", () => {
    for (const lang of ["en", "de", "it", "es"] as const) {
      expect(STRINGS[lang].common.banner).toBe("Demo, not a real product. Experiments from a GTM case study by Jakob Leve.");
    }
  });
});
