const THOUSANDS_DOTS = /^\d{1,3}(\.\d{3})+$/;
const PLAIN_NUMBER = /^\d+(\.\d+)?$/;

/**
 * Reads an amount typed the Italian or Spanish way ("1.200,00", "1.200", "2380,5")
 * or with a decimal dot ("12.5"). Returns null unless it is a finite positive number.
 */
export function parseAmount(input: string): number | null {
  let s = input.replace(/[\s€]/g, "");
  const hasDot = s.includes(".");
  const hasComma = s.includes(",");
  if (hasDot && hasComma) s = s.replace(/\./g, "").replace(/,/g, ".");
  else if (hasDot && THOUSANDS_DOTS.test(s)) s = s.replace(/\./g, "");
  else s = s.replace(/,/g, ".");
  if (!PLAIN_NUMBER.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}
