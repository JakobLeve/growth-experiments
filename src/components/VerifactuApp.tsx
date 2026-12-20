import { useEffect, useRef, useState } from "react";
import { verifactuT, type VerifactuLang } from "../i18n/verifactuStrings";
import { t } from "../i18n/strings";
import { track } from "../client/analytics";
import { errorText, postJson } from "../client/api";
import { useTurnstile } from "../client/useTurnstile";
import { ANNOUNCED_POSTPONEMENT, DEADLINES, STATUS_DATE, daysUntil, verifactuFacts, type Entity, type Method, type Territory, type VerifactuFacts, type Volume } from "../lib/verifactu";
import { fill, formatDate, formatMonth } from "../lib/format";
import { ActionBar } from "./ActionBar";
import { Gate } from "./Gate";
import { Redactor } from "./Redactor";
import { FilePick } from "./FilePick";
import { plainTitle } from "../lib/title";
import { ToolTitle } from "./ToolTitle";
import { OptionCards } from "./OptionCards";

interface VerifactuResult {
  facts: VerifactuFacts; isInvoice: boolean | null; missingFields: { field: string; explanation: string }[];
  plan: string[]; summary: string; resultText: string; resultSig: string;
}

const tool = "verifactu_check" as const;

export default function VerifactuApp({ lang, siteKey }: { lang: VerifactuLang; siteKey: string }) {
  const v = verifactuT(lang);
  const s = t(lang);
  const ts = useTurnstile(siteKey);
  const [entity, setEntity] = useState<Entity | null>(null);
  const [territory, setTerritory] = useState<Territory>("common");
  const [method, setMethod] = useState<Method | null>(null);
  const [softwareName, setSoftwareName] = useState("");
  const [volume, setVolume] = useState<Volume | null>(null);
  const [pending, setPending] = useState<File | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<VerifactuResult | null>(null);
  // Paper invoices: the answer follows from the rules alone, so no AI call and no email gate.
  const local = method === "hand";
  const started = useRef(false);
  // Set after mounting, so the server-rendered page and the browser agree on the first render.
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(new Date().toISOString().slice(0, 10)), []);

  const touch = <T,>(set: (x: T) => void) => (x: T) => {
    if (!started.current) { started.current = true; track("tool_started", { tool, lang }); }
    setResult(null);
    set(x);
  };

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) setPending(file);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!entity || !method || !volume) return;
    if (local) {
      const facts = verifactuFacts({ entity, territory, method, volume });
      setError("");
      setResult({ facts, isInvoice: null, missingFields: [], plan: [], summary: "", resultText: "", resultSig: "" });
      track("result_shown", { tool, lang, applies: facts.applies, missing: 0, local: true });
      return;
    }
    setBusy(true);
    setError("");
    track("input_submitted", { tool, lang, entity, territory, method, volume, photo: !!image });
    const res = await postJson<VerifactuResult>("/api/verifactu", {
      lang, entity, territory, method, volume, softwareName: method === "software" && softwareName ? softwareName : undefined,
      image: image ?? undefined, turnstileToken: ts.token,
    });
    ts.reset();
    setBusy(false);
    if (!res.ok) {
      setError(errorText(res.error, s.errors));
      track("error_shown", { tool, reason: res.error });
      return;
    }
    setResult(res.data);
    track("result_shown", { tool, lang, applies: res.data.facts.applies, missing: res.data.missingFields.length });
  }

  const f = result?.facts;

  return (
    <>
      <ToolTitle title={v.title} lead={v.lead} />
      <p className="print-only print-head">{plainTitle(v.title)} · {formatDate(new Date().toISOString().slice(0, 10), lang)} · tools.jakobleve.com</p>
      <details className="card explainer no-print">
        <summary><strong>{v.whatTitle}</strong></summary>
        <p>{v.whatText}</p>
      </details>

      {territory === "common" && <Timeline v={v} lang={lang} entity={entity} today={today} />}

      <form className="tool-form" onSubmit={submit}>
        <label>{v.entity}</label>
        <OptionCards value={entity} onChange={touch(setEntity)} label={v.entity} options={[
          { key: "selfEmployed", icon: "person", title: v.selfEmployed, text: fill(v.entityNote, { date: formatDate(DEADLINES.selfEmployed, lang) }) },
          { key: "company", icon: "building", title: v.company, text: fill(v.entityNote, { date: formatDate(DEADLINES.company, lang) }) },
        ]} />
        <label>{v.territory}</label>
        <OptionCards value={territory} onChange={touch(setTerritory)} label={v.territory} options={[
          { key: "common", icon: "pin", title: v.common, text: v.territoryNote.common },
          { key: "basque", icon: "pin", title: v.basque, text: v.territoryNote.basque },
          { key: "navarra", icon: "pin", title: v.navarra, text: v.territoryNote.navarra },
        ]} />
        <label>{v.method}</label>
        <OptionCards value={method} onChange={touch(setMethod)} label={v.method} options={[
          { key: "hand", icon: "pen", title: v.hand, text: v.methodNote.hand },
          { key: "office", icon: "sheet", title: v.office, text: v.methodNote.office },
          { key: "software", icon: "laptop", title: v.software, text: v.methodNote.software },
        ]} />
        {method === "software" && (
          <><label htmlFor="vf-sw">{v.softwareName}</label><input id="vf-sw" maxLength={60} value={softwareName} onChange={(e) => setSoftwareName(e.target.value)} /></>
        )}
        <label>{v.volume}</label>
        <OptionCards value={volume} onChange={touch(setVolume)} label={v.volume} options={[
          { key: "few", icon: "few", title: v.few },
          { key: "many", icon: "many", title: v.many },
        ]} />

        {!local && (
          <>
            <label>{v.photo}</label>
            <p className="hint">{v.photoHint}</p>
            {!image && !pending && <FilePick label={s.quote.pickPhoto} onChange={pick} />}
            {pending && (
              <Redactor file={pending} hint={s.quote.redactHint} doneLabel={s.quote.done} undoLabel={s.quote.undo} discardLabel={s.quote.discard}
                        onDiscard={() => setPending(null)}
                        onDone={(b64) => { setImage(b64); setPending(null); track("photo_added", { tool }); }}
                        onError={() => { setPending(null); setError(s.errors.invalid); }} />
            )}
            {image && <p>{v.photoDone} ✓ <button type="button" className="link" onClick={() => setImage(null)}>{v.removePhoto}</button></p>}
          </>
        )}

        <div ref={ts.ref} style={{ marginTop: 12 }} />
        {ts.error && <p className="error">{s.errors.bot}</p>}
        {error && <p className="error">{error}</p>}
        <button className="primary" disabled={busy || !entity || !method || !volume || (!local && (!ts.token || !!pending))}>{busy ? v.loading : v.submit}</button>
        <p className="hint">{v.noLegalAdvice}</p>
      </form>

      {result && f && (
        <section className="card">
          <div className={`verdict ${f.applies === "yes" ? "likely" : f.applies === "grey" ? "borderline" : "unlikely"}`}>
            <div className="verdict-top"><strong className="big">{v.applies[f.applies]}</strong></div>
            <p>{v.appliesText[f.applies]}</p>
            {f.deadline && (
              <p className="deadline-line">
                <strong>{fill(v.deadline, { date: formatDate(f.deadline, lang) })}</strong>
                {today && <span className="countdown">{daysUntil(f.deadline, today) > 0 ? fill(v.daysLeft, { n: daysUntil(f.deadline, today) }) : v.inForce}</span>}
              </p>
            )}
            {f.deadline && <p className="hint">{v.postponement} {fill(v.statusAsOf, { date: formatDate(STATUS_DATE, lang) })}</p>}
          </div>
          {f.applies !== "foral" && (
            <>
              <h3>{v.methodTitle}</h3>
              <p>{v.methodText[method ?? "software"]}</p>
              <h3>{v.aeatTitle}</h3>
              <p>{v.aeatText[f.aeatApp]}</p>
            </>
          )}
          {result.summary && <p>{result.summary}</p>}

          {result.resultSig && (<>
          <h2 style={{ marginTop: 24 }}>{v.lockedTitle}</h2>
          <Gate lang={lang} tool={tool} country="ES" trade={null} sizeBucket="unknown" resultText={result.resultText} resultSig={result.resultSig} siteKey={siteKey}>
            {result.isInvoice !== null && (
              <>
                <h3>{v.missing}</h3>
                {result.isInvoice === false ? <p>{v.notInvoice}</p> : result.missingFields.length === 0 ? <p>{v.noMissing}</p> :
                  result.missingFields.map((m, i) => <div key={i} className="finding high"><strong>{m.field}</strong><br />{m.explanation}</div>)}
              </>
            )}
            <h3>{v.plan}</h3>
            <ol className="plan">{result.plan.map((p, i) => <li key={i}>{p}</li>)}</ol>
            <ActionBar actions={[{ icon: "download", label: v.print, primary: true, onClick: () => { track("pdf_downloaded", { tool }); window.print(); } }]} />
          </Gate>
          </>)}
          <p className="hint">{v.sources}</p>
        </section>
      )}
    </>
  );
}

/** The deadlines as four stops: today, companies, self-employed, the announced postponement. The chosen legal form is lit. */
function Timeline({ v, lang, entity, today }: { v: ReturnType<typeof verifactuT>; lang: VerifactuLang; entity: Entity | null; today: string | null }) {
  const when = (date: string) => {
    if (!today) return "";
    const n = daysUntil(date, today);
    return n > 0 ? fill(v.inDays, { n }) : v.inForce;
  };
  const stops = [
    { key: "today", date: today ? formatDate(today, lang) : "", label: v.today, sub: "", on: false },
    { key: "company", date: formatDate(DEADLINES.company, lang), label: v.companies, sub: when(DEADLINES.company), on: entity === "company" },
    { key: "selfEmployed", date: formatDate(DEADLINES.selfEmployed, lang), label: v.selfEmployedShort, sub: when(DEADLINES.selfEmployed), on: entity === "selfEmployed" },
    { key: "announced", date: formatMonth(ANNOUNCED_POSTPONEMENT, lang), label: v.announced, sub: v.notInBoe, on: false },
  ];
  return (
    <section className="timeline no-print" aria-label={v.timelineTitle}>
      <h2>{v.timelineTitle}</h2>
      <ol>
        {stops.map((s) => (
          <li key={s.key} className={`stop-${s.key}${s.on ? " on" : ""}`}>
            <span className="dot" aria-hidden="true" />
            <strong>{s.date || "\u00a0"}</strong>
            <span className="tl-label">{s.label}</span>
            {s.sub && <span className="tl-sub">{s.sub}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
