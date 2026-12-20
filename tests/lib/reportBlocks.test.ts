import { describe, expect, it } from "vitest";
import { inlines, reportBlocks } from "../../src/lib/reportBlocks";

const sample = `RELAZIONE TECNICA - CIGO EVENTI METEO
Impresa: [RAGIONE SOCIALE]

CANTIERE
Bergamo (BG), Lombardia. Indirizzo: [INDIRIZZO DEL CANTIERE].

EVENTI METEO E GIORNATE
12/11/2026 - pioggia: 13,5 mm nell'orario di lavoro. Lavoro sospeso.
19/11/2026 - pioggia: 6,8 mm. Lavoro sospeso.
I valori provengono da un modello meteorologico (Open-Meteo).`;

describe("reportBlocks", () => {
  it("finds title, headings, day lines and paragraphs", () => {
    const b = reportBlocks(sample);
    expect(b.map((x) => x.kind)).toEqual(["title", "para", "heading", "para", "heading", "day", "day", "para"]);
    expect(b[0]).toEqual({ kind: "title", text: "RELAZIONE TECNICA - CIGO EVENTI METEO" });
    expect(b[5]).toMatchObject({ kind: "day", date: "12/11/2026" });
  });

  it("marks placeholders as fields to fill in", () => {
    expect(inlines("Impresa: [RAGIONE SOCIALE].")).toEqual([
      { text: "Impresa: ", fillIn: false },
      { text: "RAGIONE SOCIALE", fillIn: true },
      { text: ".", fillIn: false },
    ]);
  });

  it("does not treat a lone placeholder line as a heading", () => {
    expect(reportBlocks("TITOLO\n[FIRMA DEL LEGALE RAPPRESENTANTE]")[1].kind).toBe("para");
  });
});
