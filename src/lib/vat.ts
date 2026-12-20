import type { Country } from "../i18n/routes";

export const VAT_RATES: Record<Country, number[]> = {
  IT: [22, 10, 5, 4],
  ES: [21, 10, 4],
};
