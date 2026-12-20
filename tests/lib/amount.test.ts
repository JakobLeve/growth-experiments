import { describe, expect, it } from "vitest";
import { parseAmount } from "../../src/lib/amount";

describe("parseAmount", () => {
  it("reads dots as thousands separators when they group by three", () => {
    expect(parseAmount("1.200")).toBe(1200);
    expect(parseAmount("12.345.678")).toBe(12345678);
  });

  it("reads the European format with dot and comma", () => {
    expect(parseAmount("1.200,00")).toBe(1200);
    expect(parseAmount("2.380,50")).toBe(2380.5);
  });

  it("reads a comma or a lone dot as decimal separator", () => {
    expect(parseAmount("2380,5")).toBe(2380.5);
    expect(parseAmount("1,5")).toBe(1.5);
    expect(parseAmount("12.5")).toBe(12.5);
    expect(parseAmount("1.2345")).toBe(1.2345);
    expect(parseAmount("2380")).toBe(2380);
  });

  it("ignores spaces and the euro sign", () => {
    expect(parseAmount(" 1 200,00 € ")).toBe(1200);
    expect(parseAmount("€2.380")).toBe(2380);
  });

  it("returns null for anything that is not a positive number", () => {
    for (const s of ["", " ", "€", "abc", "0", "0,00", "-5", "1.2.3,4,5", "1,2,3", "0x10", "1e3", "Infinity"]) {
      expect(parseAmount(s), s).toBeNull();
    }
  });
});
