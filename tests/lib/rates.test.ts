import { describe, expect, it } from "vitest";
import { RATES, LEGAL_BASIS, FLAT_FEE_EUR } from "../../src/lib/rates";

const DAY = 86_400_000;
const ms = (d: string) => Date.parse(d + "T00:00:00Z");

describe("rate tables", () => {
  for (const country of ["IT", "ES"] as const) {
    for (const type of ["business", "private"] as const) {
      it(`${country}/${type} covers all of 2026 without gaps`, () => {
        const periods = [...RATES[country][type]].sort((a, b) => ms(a.from) - ms(b.from));
        expect(periods.length).toBeGreaterThan(0);
        expect(periods[0].from <= "2026-01-01").toBe(true);
        for (let i = 1; i < periods.length; i++) {
          expect(ms(periods[i].from) - ms(periods[i - 1].to)).toBe(DAY);
        }
        expect(periods[periods.length - 1].to >= "2026-12-31").toBe(true);
      });

      // Deliberately depends on the real date: goes red as soon as a table is stale.
      it(`${country}/${type} has a rate for today`, () => {
        const today = new Date().toISOString().slice(0, 10);
        const last = [...RATES[country][type]].sort((a, b) => ms(a.from) - ms(b.from)).at(-1)!;
        expect(last.to >= today, `${country}/${type} table ends ${last.to}, add the next period`).toBe(true);
      });

      it(`${country}/${type} cites a source for every period`, () => {
        for (const p of RATES[country][type]) expect(p.source).toMatch(/https?:\/\//);
      });

      it(`${country}/${type} has a legal basis text`, () => {
        expect(LEGAL_BASIS[country][type].length).toBeGreaterThan(5);
      });
    }
    it(`${country} has a flat fee`, () => expect(FLAT_FEE_EUR[country]).toBe(40));
  }
});
