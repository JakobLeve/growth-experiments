/**
 * Legt die eigenen HubSpot-Kontakteigenschaften für die Experimente an.
 *
 * Aufruf (im Repo-Ordner):
 *   npx tsx scripts/hubspot-properties.ts            fragt den Schlüssel verdeckt ab und legt an
 *   npx tsx scripts/hubspot-properties.ts --dry-run  zeigt nur, was angelegt würde (ohne Schlüssel)
 *
 * Der Schlüssel (private App, beginnt mit "pat-") wird nirgends gespeichert.
 * Rechte der App: crm.objects.contacts.read, crm.objects.contacts.write,
 * crm.schemas.contacts.read, crm.schemas.contacts.write.
 *
 * Mehrfach ausführen ist ungefährlich: Vorhandene Eigenschaften werden übersprungen.
 * Die Sprache steht nicht hier, dafür nutzt n8n das eingebaute Feld hs_language.
 */

const API = "https://api.hubapi.com";
const GROUP_LABEL = "growth experiments";
const GROUP_NAME = "growth_experiments";

type Option = { label: string; value: string };
type PropDef = {
  name: string;
  label: string;
  type: "enumeration" | "string" | "bool" | "datetime";
  fieldType: "select" | "text" | "textarea" | "booleancheckbox" | "date";
  options?: Option[];
};

const opts = (...values: string[]): Option[] => values.map((v) => ({ label: v, value: v }));

export const PROPERTIES: PropDef[] = [
  { name: "lead_tool", label: "Experiment: Werkzeug", type: "enumeration", fieldType: "select", options: opts("quote_check", "payment_reminder", "cigo_report", "verifactu_check") },
  { name: "lead_country", label: "Experiment: Land", type: "enumeration", fieldType: "select", options: opts("IT", "ES") },
  { name: "lead_trade", label: "Experiment: Gewerk", type: "string", fieldType: "text" },
  { name: "lead_size_bucket", label: "Experiment: Betragsklasse", type: "enumeration", fieldType: "select", options: opts("<1k", "1k-5k", "5k-20k", ">20k", "unknown") },
  { name: "lead_fit", label: "Experiment: Passung", type: "enumeration", fieldType: "select", options: opts("high", "medium", "low") },
  { name: "lead_fit_reason", label: "Experiment: Begründung Passung", type: "string", fieldType: "textarea" },
  { name: "lead_utm_source", label: "Experiment: UTM-Quelle", type: "string", fieldType: "text" },
  { name: "lead_utm_campaign", label: "Experiment: UTM-Kampagne", type: "string", fieldType: "text" },
  { name: "consent_marketing", label: "Experiment: Einwilligung Werbung", type: "bool", fieldType: "booleancheckbox", options: [{ label: "Ja", value: "true" }, { label: "Nein", value: "false" }] },
  { name: "consent_timestamp", label: "Experiment: Zeitpunkt Einwilligung", type: "datetime", fieldType: "date" },
];

function body(p: PropDef, groupName: string) {
  return {
    name: p.name,
    label: p.label,
    type: p.type,
    fieldType: p.fieldType,
    groupName,
    ...(p.options ? { options: p.options.map((o, i) => ({ ...o, displayOrder: i, hidden: false })) } : {}),
  };
}

async function askHidden(question: string): Promise<string> {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) throw new Error("Bitte in einem Terminal ausführen (Schlüssel wird verdeckt abgefragt).");
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding("utf8");
  return new Promise((resolve, reject) => {
    let value = "";
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          stdout.write("\n");
          return resolve(value.trim());
        }
        if (ch === "\u0003") {
          stdin.setRawMode(false);
          return reject(new Error("Abgebrochen."));
        }
        if (ch === "\u007f") value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on("data", onData);
  });
}

async function call(token: string, method: string, path: string, json?: unknown) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: json === undefined ? undefined : JSON.stringify(json),
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  if (dryRun) {
    console.log(`Gruppe: "${GROUP_LABEL}" (intern ${GROUP_NAME}, oder die vorhandene Gruppe mit dieser Beschriftung)`);
    for (const p of PROPERTIES) console.log(JSON.stringify(body(p, GROUP_NAME)));
    console.log(`\n${PROPERTIES.length} Eigenschaften. Nichts gesendet.`);
    return;
  }

  const token = process.env.HUBSPOT_TOKEN || (await askHidden("HubSpot-Zugriffsschlüssel (pat-…, Eingabe bleibt unsichtbar): "));
  if (!token) throw new Error("Kein Schlüssel eingegeben.");

  // 1. Gruppe finden oder anlegen
  const groups = await call(token, "GET", "/crm/v3/properties/contacts/groups");
  if (groups.status === 401) throw new Error("Schlüssel abgelehnt (401). Ist er vollständig kopiert?");
  if (groups.status === 403) throw new Error("Keine Berechtigung (403). Der App fehlt crm.schemas.contacts.read.");
  if (groups.status !== 200) throw new Error(`Gruppen lesen fehlgeschlagen: ${groups.status} ${JSON.stringify(groups.data)}`);
  const existing = (groups.data.results as { name: string; label: string }[]).find(
    (g) => g.label.trim().toLowerCase() === GROUP_LABEL || g.name === GROUP_NAME,
  );
  let groupName = existing?.name;
  if (groupName) {
    console.log(`✓ Gruppe vorhanden: "${existing!.label}" (intern ${groupName})`);
  } else {
    const created = await call(token, "POST", "/crm/v3/properties/contacts/groups", { name: GROUP_NAME, label: GROUP_LABEL, displayOrder: -1 });
    if (created.status !== 201 && created.status !== 200) throw new Error(`Gruppe anlegen fehlgeschlagen: ${created.status} ${JSON.stringify(created.data)}`);
    groupName = GROUP_NAME;
    console.log(`✓ Gruppe angelegt: "${GROUP_LABEL}"`);
  }

  // 2. Eigenschaften anlegen
  let ok = 0;
  let skipped = 0;
  const failed: string[] = [];
  for (const p of PROPERTIES) {
    const r = await call(token, "POST", "/crm/v3/properties/contacts", body(p, groupName));
    if (r.status === 201 || r.status === 200) {
      ok++;
      console.log(`✓ angelegt: ${p.name}`);
    } else if (r.status === 409) {
      skipped++;
      console.log(`• schon vorhanden: ${p.name} (Typ bitte in HubSpot prüfen)`);
    } else {
      failed.push(p.name);
      console.log(`✘ ${p.name}: ${r.status} ${r.data?.message ?? JSON.stringify(r.data)}`);
    }
  }

  // 3. Eingebautes Sprachfeld prüfen
  const lang = await call(token, "GET", "/crm/v3/properties/contacts/hs_language");
  if (lang.status === 200) {
    const values = new Set((lang.data.options as Option[]).map((o) => o.value));
    const check = ["it", "es", "en"].map((v) => `${v} ${values.has(v) ? "✓" : "✘ fehlt"}`).join(", ");
    console.log(`\nSprachfeld hs_language: ${check}`);
  } else {
    console.log(`\nSprachfeld hs_language nicht lesbar: ${lang.status}`);
  }

  console.log(`\nErgebnis: ${ok} angelegt, ${skipped} vorhanden, ${failed.length} fehlgeschlagen${failed.length ? ` (${failed.join(", ")})` : ""}.`);
  if (failed.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error(`Fehler: ${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
