import { describe, expect, it } from "vitest";
import { mathIssueFinding, quoteFindings } from "../../src/lib/quoteFindings";
import { STRINGS } from "../../src/i18n/strings";

const plain = (s: string) => s.replace(/\s/g, " ");

describe("mathIssueFinding", () => {
  it("localizes arithmetic mismatches as high severity under the arithmetic title", () => {
    const f = mathIssueFinding({ code: "line_mismatch", position: 2, expected: 1500, actual: 1600 }, "it", "IT");
    expect(f.severity).toBe("high");
    expect(f.title).toBe(STRINGS.it.quote.math);
    expect(plain(f.explanation)).toContain("2");
    expect(plain(f.explanation)).toContain("1.500,00 €");
    expect(plain(f.explanation)).toContain("1.600,00 €");
  });

  it("gives an unusual vat rate its own title and medium severity", () => {
    const f = mathIssueFinding({ code: "vat_rate_unusual", rate: 21 }, "en", "IT");
    expect(f.severity).toBe("medium");
    expect(f.title).toBe(STRINGS.en.quote.vatUnusualTitle);
    expect(f.title).not.toBe(STRINGS.en.quote.math);
    expect(f.explanation).toContain("21");
    expect(f.explanation).toContain("22, 10, 5, 4");
  });

  it("turns 0 % vat into a low severity note in every language", () => {
    for (const lang of ["it", "es", "en"] as const) {
      const f = mathIssueFinding({ code: "vat_zero" }, lang, "ES");
      expect(f.severity).toBe("low");
      expect(f.title).toBe(STRINGS[lang].quote.vatZeroTitle);
      expect(f.explanation).toBe(STRINGS[lang].quote.vatZero);
    }
  });
});

describe("quoteFindings", () => {
  it("puts code findings first within each severity and sorts by severity", () => {
    const list = quoteFindings(
      {
        findings: [
          { checkId: "validity", severity: "low", title: "L", explanation: "l" },
          { checkId: "deposit", severity: "high", title: "H", explanation: "h" },
          { checkId: "vat", severity: "medium", title: "M", explanation: "m" },
        ],
        mathIssues: [{ code: "vat_zero" }, { code: "total_mismatch", expected: 2, actual: 3 }],
      },
      "en",
      "IT",
    );
    expect(list.map((f) => f.checkId)).toEqual(["total_mismatch", "deposit", "vat", "vat_zero", "validity"]);
  });
});
