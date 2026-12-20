import { useEffect, useRef, useState } from "react";
import { t } from "../i18n/strings";
import { defaultCountry, type Country, type Lang } from "../i18n/routes";
import { track } from "../client/analytics";
import { errorText, postJson } from "../client/api";
import { useTurnstile } from "../client/useTurnstile";
import type { MathIssue } from "../lib/quoteMath";
import { quoteFindings, type Finding } from "../lib/quoteFindings";
import type { SizeBucket } from "../lib/sizeBucket";
import { ActionBar } from "./ActionBar";
import { Gate } from "./Gate";
import { Redactor } from "./Redactor";
import { FilePick } from "./FilePick";
import { fill, formatDate } from "../lib/format";
import { plainTitle } from "../lib/title";
import { ToolTitle } from "./ToolTitle";
import { OptionCards } from "./OptionCards";
import { LineIcon, type LineIconName } from "./LineIcon";
import { sampleQuoteBase64 } from "../lib/sampleQuote";

/** Icons for q.checks, same order. */
const CHECK_ICONS: LineIconName[] = ["calculator", "percent", "calendar", "euro", "list", "clock"];

interface QuoteResult {
  isQuote: boolean; score: number; findings: Finding[]; trade: string | null;
  sizeBucket: SizeBucket; mathIssues: MathIssue[]; resultText: string; resultSig: string;
}

export default function QuoteApp({ lang, siteKey }: { lang: Lang; siteKey: string }) {
  const s = t(lang);
  const q = s.quote;
  const ts = useTurnstile(siteKey);
  // No country choice in the form: the page language sets the rules (Spanish page: Spain, otherwise Italy).
  const country: Country = defaultCountry(lang);
  const [trade, setTrade] = useState("");
  const [tone, setTone] = useState<"nice" | "honest" | "oldmaster">("honest");
  const [pending, setPending] = useState<File | null>(null);
  const [images, setImages] = useState<string[]>([]);
  // Index of the drawn sample page in `images`, or null.
  const [sampleAt, setSampleAt] = useState<number | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<QuoteResult | null>(null);

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (images.length === 0) track("tool_started", { tool: "quote_check", lang });
    setPending(file);
  }

  function takeSample() {
    track("tool_started", { tool: "quote_check", lang, sample: true });
    setSampleAt(0);
    setImages([sampleQuoteBase64(country)]);
  }

  function removePage(i: number) {
    setImages(images.filter((_, k) => k !== i));
    if (sampleAt === i) setSampleAt(null);
    else if (sampleAt !== null && sampleAt > i) setSampleAt(sampleAt - 1);
  }

  async function submit() {
    setBusy(true);
    setError("");
    track("input_submitted", { tool: "quote_check", lang, country, tone, pages: images.length, sample: sampleAt !== null });
    const res = await postJson<QuoteResult>("/api/quote", { lang, country, trade: trade || undefined, tone, images, turnstileToken: ts.token });
    ts.reset();
    setBusy(false);
    if (!res.ok) {
      setError(errorText(res.error, s.errors));
      track("error_shown", { tool: "quote_check", reason: res.error });
      return;
    }
    setResult(res.data);
    track("result_shown", { tool: "quote_check", lang, isQuote: res.data.isQuote, score: res.data.score });
  }

  const findings = result ? quoteFindings(result, lang, country) : [];
  const top = findings.slice(0, 3);
  const rest = findings.slice(3);

  const sev = { high: q.sevHigh, medium: q.sevMedium, low: q.sevLow } as const;
  const FindingView = ({ f }: { f: Finding }) => (
    <div className={`finding ${f.severity}`}>
      <span className={`sev sev-${f.severity}`}>{sev[f.severity]}</span>
      <strong>{f.title}</strong><br />{f.explanation}
    </div>
  );

  return (
    <>
      <ToolTitle title={q.title} lead={q.lead} />
      <p className="print-only print-head">{plainTitle(q.title)} · {formatDate(new Date().toISOString().slice(0, 10), lang)} · tools.jakobleve.com</p>

      {!result && (
        <ul className="check-list" aria-label={q.checksTitle}>
          {q.checks.map((c, i) => <li key={c}><LineIcon name={CHECK_ICONS[i]} size={18} />{c}</li>)}
        </ul>
      )}

      {!result && (
        <div className="tool-form">
          <label>{q.photo}</label>
          {images.length > 0 && (
            <ul className="pages">
              {images.map((img, i) => (
                <li key={i}>
                  <button type="button" className="page-thumb" onClick={() => setPreview(i)} aria-label={q.viewPage}>
                    <img src={`data:image/jpeg;base64,${img}`} alt="" />
                  </button>
                  <span>{i === sampleAt ? q.samplePage : fill(q.page, { n: i + 1 })}</span>
                  <button type="button" className="link" onClick={() => setPreview(i)}>{q.viewPage}</button>
                  <button type="button" className="link" onClick={() => removePage(i)}>{q.removePage}</button>
                </li>
              ))}
            </ul>
          )}
          {images.length < 3 && !pending && <FilePick big={images.length === 0} label={images.length ? q.addPhoto : q.pickPhoto} onChange={pick} />}
          {images.length === 0 && !pending && (
            <div className="sample-offer">
              <span className="sample-thumb" aria-hidden="true"><LineIcon name="doc" size={22} /></span>
              <p><strong>{q.sampleAsk}</strong> {q.sampleText}</p>
              <button type="button" onClick={takeSample}>{q.sampleButton}</button>
            </div>
          )}
          <p className="hint">{q.maxPhotos} {q.photoPrivacy}</p>

          {pending && (
            <Redactor file={pending} hint={q.redactHint} doneLabel={q.done} undoLabel={q.undo} discardLabel={q.discard}
                      onDone={(b64) => { setImages([...images, b64]); setPending(null); }}
                      onDiscard={() => setPending(null)}
                      onError={() => { setPending(null); setError(s.errors.invalid); }} />
          )}

          <label htmlFor="quote-trade">{q.trade}</label>
          <input id="quote-trade" maxLength={60} value={trade} onChange={(e) => setTrade(e.target.value)} />
          <div className="place-chips" role="group" aria-label={q.trade}>
            {q.tradeExamples.map((x) => {
              const on = trade === x;
              return <button type="button" key={x} className={on ? "on" : ""} aria-pressed={on} onClick={() => setTrade(on ? "" : x)}>{x}</button>;
            })}
          </div>

          <label>{q.tone}</label>
          <OptionCards value={tone} onChange={setTone} label={q.tone} options={[
            { key: "nice", icon: "smile", title: q.toneNice, text: <q>{q.toneSample.nice}</q> },
            { key: "honest", icon: "target", title: q.toneHonest, text: <q>{q.toneSample.honest}</q> },
            { key: "oldmaster", icon: "hammer", title: q.toneOldmaster, text: <q>{q.toneSample.oldmaster}</q> },
          ]} />

          <div ref={ts.ref} style={{ marginTop: 12 }} />
          {ts.error && <p className="error">{s.errors.bot}</p>}
          {error && <p className="error">{error}</p>}
          <button className="primary" style={{ marginTop: 24 }} disabled={busy || images.length === 0 || !!pending || !ts.token} onClick={submit}>
            {busy ? q.loading : q.submit}
          </button>
          <p className="hint">{s.common.noLegalAdvice}</p>
        </div>
      )}

      {result && !result.isQuote && <div className="card"><p>{q.notQuote}</p></div>}

      {result && result.isQuote && (
        <section className="card">
          <ScoreRing score={result.score} label={q.scoreOf} />
          {images.length > 0 && (
            <p className="view-quote no-print">
              <button type="button" className="link" onClick={() => setPreview(0)}>
                <LineIcon name="doc" size={18} />{sampleAt !== null ? q.samplePage : q.viewQuote}
              </button>
            </p>
          )}
          <h2>{q.top3}</h2>
          {top.map((f, i) => <FindingView key={i} f={f} />)}
          <Gate lang={lang} tool="quote_check" country={country} trade={result.trade ?? (trade || null)} sizeBucket={result.sizeBucket}
                resultText={result.resultText} resultSig={result.resultSig} siteKey={siteKey}>
            {rest.length > 0 && <h2>{q.allFindings}</h2>}
            {rest.map((f, i) => <FindingView key={i} f={f} />)}
            <ActionBar actions={[{ icon: "download", label: q.print, primary: true, onClick: () => { track("pdf_downloaded", { tool: "quote_check" }); window.print(); } }]} />
          </Gate>
        </section>
      )}

      {preview !== null && images[preview] && (
        <PagePreview images={images} index={preview} onIndex={setPreview} onClose={() => setPreview(null)}
                     title={(i) => (i === sampleAt ? q.samplePage : fill(q.page, { n: i + 1 }))} closeLabel={q.closePreview} />
      )}
    </>
  );
}

/** A page in large, as a native modal dialog: Escape, the close button and a click beside the page close it. */
function PagePreview({ images, index, onIndex, onClose, title, closeLabel }: {
  images: string[]; index: number; onIndex: (i: number) => void; onClose: () => void;
  title: (i: number) => string; closeLabel: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className="page-preview no-print" aria-label={title(index)} onClose={onClose}
            onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <div className="page-preview-bar">
        <strong>{title(index)}</strong>
        {images.length > 1 && (
          <span className="page-preview-nav">
            {images.map((_, i) => (
              <button key={i} type="button" className={i === index ? "on" : ""} aria-pressed={i === index} onClick={() => onIndex(i)}>{i + 1}</button>
            ))}
          </span>
        )}
        <button type="button" className="page-preview-close" onClick={() => ref.current?.close()}>{closeLabel}</button>
      </div>
      <img src={`data:image/jpeg;base64,${images[index]}`} alt={title(index)} />
    </dialog>
  );
}

/** Score as a ring: orange arc for the share of 100, number in the middle. */
function ScoreRing({ score, label }: { score: number; label: string }) {
  const r = 52, len = 2 * Math.PI * r;
  return (
    <div className="score-ring" role="img" aria-label={`${score} ${label}`}>
      <svg width="132" height="132" viewBox="0 0 132 132" aria-hidden="true">
        <circle cx="66" cy="66" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="12" />
        <circle cx="66" cy="66" r={r} fill="none" stroke="var(--accent)" strokeWidth="12" strokeLinecap="round"
                strokeDasharray={`${(len * score) / 100} ${len}`} transform="rotate(-90 66 66)" />
      </svg>
      <span><strong>{score}</strong><small>{label}</small></span>
    </div>
  );
}
