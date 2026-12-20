import type { Country } from "../../i18n/routes";

export interface CheckItem { id: string; label: string; required: boolean; source?: string }

export const BASE_CHECKS: CheckItem[] = [
  { id: "scope", label: "Work described clearly enough that the customer knows what is and is not included", required: false },
  { id: "quantities", label: "Quantity and unit for each position", required: false },
  { id: "unit_prices", label: "Unit price next to each quantity", required: false },
  { id: "exclusions", label: "What is not included", required: false },
  { id: "validity", label: "Validity period of the quote", required: false },
  { id: "payment_terms", label: "Payment terms and due date", required: false },
  { id: "deposit", label: "Deposit or staged payments for larger jobs", required: false },
  { id: "schedule", label: "Planned start and duration of the work", required: false },
  { id: "extras", label: "How extra work requested on site is priced", required: false },
  { id: "company_details", label: "Business name, address, VAT number and contact", required: false },
  { id: "vat", label: "VAT rate and amount shown separately", required: false },
  { id: "acceptance", label: "Space for the customer to accept and sign", required: false },
];

// Research (2026-11-20): no legal requirement for a general trade quote could be
// confirmed from a primary source, so both lists stay empty. See task report.
export const COUNTRY_CHECKS: Record<Country, CheckItem[]> = { IT: [], ES: [] };

export function checksFor(country: Country): CheckItem[] {
  return [...BASE_CHECKS, ...COUNTRY_CHECKS[country]];
}
