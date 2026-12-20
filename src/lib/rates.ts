import type { Country } from "../i18n/routes";

export type CustomerType = "business" | "private";
export interface RatePeriod { from: string; to: string; ratePercent: number; source: string }

export const RATES: Record<Country, Record<CustomerType, RatePeriod[]>> = {
  IT: {
    business: [
      {
        from: "2026-01-01",
        to: "2026-06-30",
        ratePercent: 10.15,
        source:
          "https://www.gazzettaufficiale.it/eli/gu/2026/01/20/15/sg/pdf (GU n. 15 del 20/01/2026, comunicato MEF 26A00172: tasso di riferimento 2,15 % + 8 punti, art. 5 e art. 2 D.Lgs. 231/2002)",
      },
      {
        from: "2026-07-01",
        to: "2026-12-31",
        ratePercent: 10.4,
        source:
          "https://www.gazzettaufficiale.it/eli/gu/2026/07/16/163/sg/pdf (GU n. 163 del 16/07/2026, comunicato MEF 26A03514: tasso di riferimento 2,40 % + 8 punti)",
      },
    ],
    private: [
      {
        from: "2026-01-01",
        to: "2026-12-31",
        ratePercent: 1.6,
        source:
          "https://www.gazzettaufficiale.it/eli/gu/2025/12/13/289/sg/pdf (GU n. 289 del 13/12/2025, DM 10/12/2025 25A06705: saggio degli interessi legali 1,60 % dal 1/1/2026)",
      },
    ],
  },
  ES: {
    business: [
      {
        from: "2026-01-01",
        to: "2026-06-30",
        ratePercent: 10.15,
        source:
          "https://www.boe.es/boe/dias/2025/12/31/pdfs/BOE-A-2025-27201.pdf (BOE n. 315 de 31/12/2025, Resolución de 23/12/2025 de la Secretaría General del Tesoro: 2,15 % + 8 puntos = 10,15 %)",
      },
      {
        from: "2026-07-01",
        to: "2026-12-31",
        ratePercent: 10.4,
        source:
          "https://www.boe.es/boe/dias/2026/07/01/pdfs/BOE-A-2026-14327.pdf (BOE n. 159 de 01/07/2026, Resolución de 30/06/2026 de la Secretaría General del Tesoro: 10,40 %)",
      },
    ],
    private: [
      {
        from: "2026-01-01",
        to: "2026-12-31",
        ratePercent: 3.25,
        source:
          "https://www.boe.es/buscar/act.php?id=BOE-A-2022-22128 (Ley 31/2022, disp. adic. 42.ª: 3,25 %; vigente en 2026 por prórroga de los Presupuestos de 2023, art. 134.4 CE, ver https://www.boe.es/boe/dias/2026/01/13/pdfs/BOE-A-2026-678.pdf)",
      },
    ],
  },
};

export const FLAT_FEE_EUR: Record<Country, number> = { IT: 40, ES: 40 };

export const LEGAL_BASIS: Record<Country, Record<CustomerType, string>> = {
  IT: {
    business: "D.Lgs. 9 ottobre 2002, n. 231 (interessi di mora, art. 5; indennizzo forfettario di 40 euro, art. 6)",
    private: "artt. 1224 e 1284 del Codice civile (interessi legali)",
  },
  ES: {
    business: "Ley 3/2004, de 29 de diciembre (interés de demora, art. 7; indemnización de 40 euros, art. 8)",
    private: "art. 1108 del Código Civil (interés legal del dinero)",
  },
};
