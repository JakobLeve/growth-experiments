import type { Country } from "../i18n/routes";

/**
 * A made-up painter's quote, drawn in the browser so the check can be tried without a photo of one's own.
 * It has gaps on purpose (no validity date, vague payment terms, no VAT number, no space to sign)
 * and one line that does not add up (1 × 80,00 shown as 90,00). The client name is already blacked out.
 * Returns the JPEG as base64 without the data: prefix, as the API expects.
 */
interface Sheet {
  company: string; address: string; phone: string; title: string; place: string; client: string; subject: string;
  cols: [string, string, string, string, string];
  rows: [string, string, string, string, string][];
  subtotal: string; vat: string; vatValue: string; total: string; totalValue: string; payment: string; bye: string;
}

const SHEETS: Record<Country, Sheet> = {
  IT: {
    company: "Tinteggiature Esempio", address: "Via dell'Esempio 12, 24100 Bergamo", phone: "Tel. 035 000 0000",
    title: "PREVENTIVO n. 2026/118", place: "Bergamo, 14/12/2026", client: "Spett.le cliente:", subject: "Oggetto: tinteggiatura appartamento, 3 locali",
    cols: ["Descrizione", "Q.tà", "U.m.", "Prezzo", "Importo"],
    rows: [
      ["Raschiatura e stuccatura pareti", "120", "m²", "4,50", "540,00"],
      ["Idropittura bianca, due mani", "120", "m²", "7,00", "840,00"],
      ["Protezione pavimenti e mobili", "1", "corpo", "150,00", "150,00"],
      ["Smaltimento materiali", "1", "corpo", "80,00", "90,00"],
    ],
    subtotal: "Imponibile", vat: "IVA 22 %", vatValue: "356,40", total: "Totale", totalValue: "€ 1.976,40",
    payment: "Pagamento: da concordare.", bye: "Cordiali saluti",
  },
  ES: {
    company: "Pinturas Ejemplo", address: "C/ del Ejemplo 12, 46001 Valencia", phone: "Tel. 960 000 000",
    title: "PRESUPUESTO n.º 2026/118", place: "Valencia, 14/12/2026", client: "Cliente:", subject: "Asunto: pintura de piso, 3 habitaciones",
    cols: ["Descripción", "Cant.", "Ud.", "Precio", "Importe"],
    rows: [
      ["Rascado y emplastecido de paredes", "120", "m²", "4,50", "540,00"],
      ["Pintura plástica blanca, dos manos", "120", "m²", "7,00", "840,00"],
      ["Protección de suelos y muebles", "1", "ud.", "150,00", "150,00"],
      ["Retirada de residuos", "1", "ud.", "80,00", "90,00"],
    ],
    subtotal: "Base imponible", vat: "IVA 21 %", vatValue: "340,20", total: "Total", totalValue: "1.960,20 €",
    payment: "Forma de pago: a convenir.", bye: "Atentamente",
  },
};

export function sampleQuoteBase64(country: Country): string {
  const d = SHEETS[country];
  const W = 1000, H = 1414;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const font = (w: number, px: number) => `${w} ${px}px Helvetica, Arial, sans-serif`;
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#1b1b1b";
  const L = 80, R = W - 80;

  g.font = font(700, 34); g.fillText(d.company, L, 120);
  g.font = font(400, 20); g.fillStyle = "#444";
  g.fillText(d.address, L, 156); g.fillText(d.phone, L, 184);
  g.fillStyle = "#1b1b1b"; g.fillRect(L, 214, R - L, 3);

  g.font = font(700, 26); g.fillText(d.title, L, 280);
  g.font = font(400, 20); g.textAlign = "right"; g.fillText(d.place, R, 280); g.textAlign = "left";
  g.fillText(d.client, L, 336);
  g.fillStyle = "#000"; g.fillRect(L + g.measureText(d.client).width + 14, 316, 300, 28);
  g.fillStyle = "#1b1b1b"; g.fillText(d.subject, L, 380);

  // Table: description left, numbers right-aligned in four columns.
  const colX = [L, 600, 680, 800, R];
  let y = 450;
  g.font = font(700, 18);
  d.cols.forEach((t, i) => { g.textAlign = i === 0 ? "left" : "right"; g.fillText(t, colX[i], y); });
  g.fillRect(L, y + 14, R - L, 2);
  g.font = font(400, 19);
  for (const row of d.rows) {
    y += 56;
    row.forEach((t, i) => { g.textAlign = i === 0 ? "left" : "right"; g.fillText(t, colX[i], y); });
    g.fillStyle = "#d8d8d8"; g.fillRect(L, y + 18, R - L, 1); g.fillStyle = "#1b1b1b";
  }

  y += 80;
  const sum = (label: string, value: string, bold = false) => {
    g.font = font(bold ? 700 : 400, bold ? 22 : 19);
    g.textAlign = "left"; g.fillText(label, 560, y);
    g.textAlign = "right"; g.fillText(value, R, y);
    y += 40;
  };
  sum(d.subtotal, "1.620,00");
  sum(d.vat, d.vatValue);
  g.fillRect(560, y - 26, R - 560, 2);
  y += 6;
  sum(d.total, d.totalValue, true);

  g.textAlign = "left"; g.font = font(400, 20);
  g.fillText(d.payment, L, y + 60);
  g.fillText(d.bye, L, y + 140);
  g.font = font(700, 20); g.fillText(d.company, L, y + 172);

  return c.toDataURL("image/jpeg", 0.85).split(",")[1];
}
