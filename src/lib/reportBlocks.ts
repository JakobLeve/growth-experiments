/**
 * Splits the plain-text CIGO report into blocks for display and print. The text itself stays
 * plain (it is copied, signed and mailed as is); only the rendering adds structure.
 */
export type Inline = { text: string; fillIn: boolean };
export type Block =
  | { kind: "title"; text: string }
  | { kind: "heading"; text: string }
  | { kind: "day"; date: string; rest: Inline[] }
  | { kind: "para"; lines: Inline[][] };

const DAY = /^(\d{2}\/\d{2}\/\d{4})\s*[-–:]\s*(.*)$/;

/** A heading is a short line in capitals without a final full stop, e.g. "NESSO CAUSALE". */
function isHeading(line: string): boolean {
  const letters = line.replace(/[^A-Za-zÀ-ÿ]/g, "");
  return line.length <= 60 && letters.length >= 4 && letters === letters.toUpperCase() && !/[.]$/.test(line) && !/^\[.*\]$/.test(line);
}

/** Marks "[RAGIONE SOCIALE]" style placeholders so the reader sees what is still to fill in. */
export function inlines(line: string): Inline[] {
  const out: Inline[] = [];
  const re = /\[[^\]]+\]/g;
  let last = 0;
  for (const m of line.matchAll(re)) {
    if (m.index! > last) out.push({ text: line.slice(last, m.index), fillIn: false });
    out.push({ text: m[0].slice(1, -1), fillIn: true });
    last = m.index! + m[0].length;
  }
  if (last < line.length) out.push({ text: line.slice(last), fillIn: false });
  return out;
}

export function reportBlocks(report: string): Block[] {
  const blocks: Block[] = [];
  let para: Inline[][] = [];
  const flush = () => { if (para.length) blocks.push({ kind: "para", lines: para }); para = []; };
  report.replace(/\r\n/g, "\n").split("\n").forEach((raw) => {
    const line = raw.trim();
    if (!line) { flush(); return; }
    const day = DAY.exec(line);
    if (day) { flush(); blocks.push({ kind: "day", date: day[1], rest: inlines(day[2]) }); return; }
    if (isHeading(line)) {
      flush();
      blocks.push({ kind: blocks.length === 0 ? "title" : "heading", text: line.replace(/:$/, "") });
      return;
    }
    para.push(inlines(line));
  });
  flush();
  return blocks;
}
