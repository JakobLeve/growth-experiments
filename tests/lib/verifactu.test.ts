import { describe, expect, it } from "vitest";
import { daysUntil, verifactuFacts } from "../../src/lib/verifactu";

describe("verifactuFacts", () => {
  it("uses the BOE deadlines per legal form", () => {
    expect(verifactuFacts({ entity: "company", territory: "common", method: "software", volume: "many" }))
      .toEqual({ applies: "yes", deadline: "2027-01-01", method: "change", aeatApp: "notEnough" });
    expect(verifactuFacts({ entity: "selfEmployed", territory: "common", method: "software", volume: "few" }).deadline).toBe("2027-07-01");
  });

  it("treats hand-written invoices as not affected and Word/Excel as grey", () => {
    expect(verifactuFacts({ entity: "selfEmployed", territory: "common", method: "hand", volume: "few" }).applies).toBe("no");
    expect(verifactuFacts({ entity: "selfEmployed", territory: "common", method: "office", volume: "few" })).toEqual({ applies: "grey", deadline: "2027-07-01", method: "grey", aeatApp: "enough" });
  });

  it("sends Basque Country and Navarra to their own systems", () => {
    for (const territory of ["basque", "navarra"] as const) {
      expect(verifactuFacts({ entity: "company", territory, method: "software", volume: "many" })).toEqual({ applies: "foral", deadline: null, method: "ok", aeatApp: "na" });
    }
  });
});

describe("daysUntil", () => {
  it("counts whole days and turns negative after the date", () => {
    expect(daysUntil("2027-01-01", "2026-12-20")).toBe(12);
    expect(daysUntil("2027-07-01", "2026-12-20")).toBe(193);
    expect(daysUntil("2027-01-01", "2027-01-01")).toBe(0);
    expect(daysUntil("2027-01-01", "2027-01-05")).toBe(-4);
  });
});
