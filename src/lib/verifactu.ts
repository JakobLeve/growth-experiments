/**
 * VeriFactu rules (Real Decreto 1007/2023), hard-coded so the model cannot invent law.
 * Checked 23.11.2026: deadlines from RDL 15/2025 (consolidated RD 1007/2023 in the BOE). The
 * postponement to October 2028 announced by Hacienda on 5.10.2026 is not in the BOE.
 */
export const STATUS_DATE = "2026-11-23";
export const DEADLINES = { company: "2027-01-01", selfEmployed: "2027-07-01" } as const;
export const ANNOUNCED_POSTPONEMENT = "2028-10";

export type Entity = "company" | "selfEmployed";
export type Territory = "common" | "basque" | "navarra";
export type Method = "hand" | "office" | "software";
export type Volume = "few" | "many";

export interface VerifactuFacts {
  /** yes: affected; grey: depends on how the tool is used; no: not while invoicing by hand; foral: own regional system instead. */
  applies: "yes" | "grey" | "no" | "foral";
  deadline: string | null;
  /** ok: may stay as is; grey: check or switch; change: needs a VeriFactu-compliant version. */
  method: "ok" | "grey" | "change";
  /** Whether the free AEAT invoicing app is likely enough. */
  aeatApp: "enough" | "notEnough" | "na";
}

export function verifactuFacts(i: { entity: Entity; territory: Territory; method: Method; volume: Volume }): VerifactuFacts {
  if (i.territory !== "common") return { applies: "foral", deadline: null, method: "ok", aeatApp: "na" };
  const deadline = DEADLINES[i.entity];
  const aeatApp = i.volume === "few" ? "enough" : "notEnough";
  if (i.method === "hand") return { applies: "no", deadline, method: "ok", aeatApp };
  if (i.method === "office") return { applies: "grey", deadline, method: "grey", aeatApp };
  return { applies: "yes", deadline, method: "change", aeatApp };
}

/** Whole days from `today` to `date` (both YYYY-MM-DD); negative once the date has passed. */
export function daysUntil(date: string, today: string): number {
  return Math.round((Date.parse(date + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86_400_000);
}
