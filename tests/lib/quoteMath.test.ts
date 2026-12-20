import { describe, expect, it } from "vitest";
import { checkQuoteMath } from "../../src/lib/quoteMath";

const good = {
  positions: [
    { quantity: 120, unitPrice: 12.5, lineTotal: 1500 },
    { quantity: 1, unitPrice: 300, lineTotal: 300 },
  ],
  subtotal: 1800, vatRate: 22, vatAmount: 396, total: 2196,
};

describe("checkQuoteMath", () => {
  it("finds nothing in a correct quote", () => {
    expect(checkQuoteMath(good, "IT")).toEqual([]);
  });

  it("finds a wrong line total with position, expected and actual value", () => {
    const q = { ...good, positions: [{ quantity: 120, unitPrice: 12.5, lineTotal: 1600 }, good.positions[1]] };
    expect(checkQuoteMath(q, "IT")).toContainEqual({ code: "line_mismatch", position: 1, expected: 1500, actual: 1600 });
  });

  it("finds subtotal, vat and total mismatches as structured issues", () => {
    const issues = checkQuoteMath({ ...good, subtotal: 1700, vatAmount: 400, total: 2000 }, "IT");
    expect(issues).toEqual([
      { code: "subtotal_mismatch", expected: 1800, actual: 1700 },
      { code: "vat_mismatch", rate: 22, expected: 374, actual: 400 },
      { code: "total_mismatch", expected: 2100, actual: 2000 },
    ]);
  });

  it("flags a vat rate unusual for the country", () => {
    expect(checkQuoteMath({ ...good, vatRate: 21, vatAmount: 378, total: 2178 }, "IT")).toEqual([{ code: "vat_rate_unusual", rate: 21 }]);
    expect(checkQuoteMath({ ...good, vatRate: 21, vatAmount: 378, total: 2178 }, "ES")).toEqual([]);
  });

  it("treats 0 % vat as a note to check reverse charge or exemption, not as an unusual rate", () => {
    expect(checkQuoteMath({ ...good, vatRate: 0, vatAmount: 0, total: 1800 }, "IT")).toEqual([{ code: "vat_zero" }]);
  });

  it("skips checks when values are missing", () => {
    expect(checkQuoteMath({ positions: [{ quantity: null, unitPrice: null, lineTotal: 100 }], subtotal: null, vatRate: null, vatAmount: null, total: null }, "ES")).toEqual([]);
  });
});
