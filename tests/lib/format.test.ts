import { describe, expect, it } from "vitest";
import { fill, formatDate, formatMoney } from "../../src/lib/format";

const plain = (s: string) => s.replace(/\s/g, " ");

describe("format", () => {
  it("formats euro amounts per language", () => {
    expect(plain(formatMoney(1200, "it"))).toBe("1.200,00 €");
    expect(plain(formatMoney(1200.5, "en"))).toBe("€1,200.50");
  });

  it("formats ISO dates per language without shifting the day", () => {
    expect(formatDate("2026-01-01", "it")).toBe("01/01/2026");
    expect(formatDate("2026-12-31", "es")).toBe("31/12/2026");
    expect(formatDate("2026-12-31", "en")).toBe("31/12/2026");
  });

  it("fills placeholders", () => {
    expect(fill("From {from} to {to}.", { from: "a", to: 2 })).toBe("From a to 2.");
    expect(fill("{missing} stays", {})).toBe("{missing} stays");
  });
});
