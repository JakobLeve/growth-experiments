import { useEffect, useRef, useState } from "react";
import { cigoT, type CigoLang } from "../i18n/cigoStrings";
import { t } from "../i18n/strings";
import { track } from "../client/analytics";
import { errorText, postJson } from "../client/api";
import { useTurnstile } from "../client/useTurnstile";
import { FROST_C, filingDeadline, HEAT_C, judgeDay, LOWEST_RAIN_THRESHOLD, RAIN_THRESHOLDS, WIND_KN, type Event, type Group, type Verdict } from "../lib/cigo";
import { fill, formatDate, formatNumber } from "../lib/format";
import { reportBlocks, type Inline } from "../lib/reportBlocks";
import { ActionBar, Icon, shareText } from "./ActionBar";
import { Gate } from "./Gate";
import { ToolTitle } from "./ToolTitle";

interface Place { name: string; province: string | null; region: string | null; latitude: number; longitude: number; elevation: number | null }
interface Day {
  date: string; rainWork: number; rainMaxHour: number; rainDay: number; minTempMorning: number | null;
  maxWind: number | null; maxTemp: number | null; maxApparent: number | null; highlight: boolean;
  /** Today: hours so far plus the forecast for the rest of the day. */
  today?: boolean;
}
interface JudgedDay extends Omit<Day, "highlight"> { verdict: Verdict; events: Event[] }
interface CigoResult {
  isWork: boolean; group: Group; trade: string; phase: string; workers: number | null; summary: string;
  days: JudgedDay[]; report: string; resultText: string; resultSig: string;
}

const MAX_DAYS = 15;

/** Quick picks under the search field; Bergamo is chosen on load so steps 2 and 3 show at once. */
const PRESETS: Place[] = [
  { name: "Bergamo", province: "Bergamo", region: "Lombardia", latitude: 45.69601, longitude: 9.66721, elevation: 249 },
  { name: "Milano", province: "Milano", region: "Lombardia", latitude: 45.46427, longitude: 9.18951, elevation: 122 },
  { name: "Torino", province: "Torino", region: "Piemonte", latitude: 45.07049, longitude: 7.68682, elevation: 239 },
  { name: "Bologna", province: "Bologna", region: "Emilia-Romagna", latitude: 44.49381, longitude: 11.33875, elevation: 54 },
  { name: "Roma", province: "Roma", region: "Lazio", latitude: 41.89193, longitude: 12.51133, elevation: 20 },
  { name: "Napoli", province: "Napoli", region: "Campania", latitude: 40.85216, longitude: 14.26811, elevation: 17 },
];
const samePlace = (a: Place | null, b: Place) => !!a && a.latitude === b.latitude && a.longitude === b.longitude;
const tool = "cigo_report" as const;

/** Browser speech recognition, where offered (Chrome, Safari). Not typed in lib.dom. */
type Recognition = { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: ((e: any) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
function speechCtor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export default function CigoApp({ lang, siteKey }: { lang: CigoLang; siteKey: string }) {
  const c = cigoT(lang);
  const s = t(lang);
  const ts = useTurnstile(siteKey);
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [days, setDays] = useState<Day[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [work, setWork] = useState("");
  const [listening, setListening] = useState(false);
  const [canDictate, setCanDictate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CigoResult | null>(null);
  // After a change of days or work the result stays visible but is marked as outdated.
  const [stale, setStale] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedData, setCopiedData] = useState(false);
  const started = useRef(false);
  const recRef = useRef<Recognition | null>(null);

  useEffect(() => setCanDictate(!!speechCtor()), []);
  useEffect(() => { void choose(PRESETS[0], true); }, []);

  // Suggestions while typing, debounced; stale answers are ignored.
  useEffect(() => {
    if (query.trim().length < 2) { setPlaces(null); return; }
    let live = true;
    const id = setTimeout(async () => {
      try {
        const res = await fetch(`/api/cigo/places?lang=${lang}&q=${encodeURIComponent(query.trim())}`);
        const data = (await res.json()) as { places?: Place[]; error?: string };
        if (live) setPlaces(data.places ?? []);
      } catch {
        if (live) setPlaces([]);
      }
    }, 250);
    return () => { live = false; clearTimeout(id); };
  }, [query, lang]);

  async function choose(p: Place, preset = false) {
    setPlace(p);
    setQuery("");
    setPlaces(null);
    setDays(null);
    setPicked([]);
    setResult(null);
    setError("");
    if (!preset) track("place_selected", { tool, lang, region: p.region });
    try {
      const res = await fetch(`/api/cigo/weather?lat=${p.latitude}&lon=${p.longitude}`);
      const data = (await res.json()) as { days?: Day[]; error?: string };
      if (!res.ok || !data.days) throw new Error(data.error ?? "generic");
      setDays(data.days);
      const auto = data.days.filter((d) => d.highlight).length;
      track("weather_shown", { tool, lang, eventDays: auto });
    } catch (err) {
      setError(errorText(err instanceof Error ? err.message : "generic", s.errors));
    }
  }

  function toggle(date: string) {
    if (!started.current) { started.current = true; track("tool_started", { tool, lang }); }
    if (result) setStale(true);
    setError("");
    setPicked((cur) => {
      if (cur.includes(date)) return cur.filter((d) => d !== date);
      if (cur.length >= MAX_DAYS) { setError(c.maxDays); return cur; }
      return [...cur, date].sort();
    });
  }

  // Before the result, days above the lowest threshold count; after it, those above the threshold of the recognised work.
  const isEvent = (d: Day) => (result ? judgeDay(d, result.group).verdict === "likely" : d.highlight);
  const eventDays = (days ?? []).filter(isEvent).map((d) => d.date);
  const allPicked = eventDays.length > 0 && eventDays.every((d) => picked.includes(d));

  function pickAll() {
    if (!started.current) { started.current = true; track("tool_started", { tool, lang }); }
    if (result) setStale(true);
    setError("");
    if (allPicked) { setPicked([]); return; }
    // Above the limit, keep the days with the most rain in working hours.
    const byRain = (days ?? []).filter(isEvent).sort((a, b) => b.rainWork - a.rainWork).map((d) => d.date);
    if (byRain.length > MAX_DAYS) setError(c.maxDays);
    setPicked(byRain.slice(0, MAX_DAYS).sort());
    track("days_select_all", { tool, lang, days: Math.min(byRain.length, MAX_DAYS) });
  }

  function printReport() {
    if (!result || !place) return;
    track("pdf_downloaded", { tool });
    // The title becomes the PDF file name and the browser's page header.
    const before = document.title;
    document.title = `Relazione tecnica CIGO - ${place.name} - ${result.days.map((d) => d.date.slice(8, 10) + "." + d.date.slice(5, 7)).join(", ")}`;
    window.print();
    document.title = before;
  }

  function dictate() {
    const Ctor = speechCtor();
    if (!Ctor) return;
    if (listening) { recRef.current?.stop(); return; }
    const rec = new Ctor();
    rec.lang = "it-IT";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const text = Array.from(e.results as ArrayLike<{ 0: { transcript: string } }>).map((r) => r[0].transcript).join(" ");
      setWork((w) => (w ? `${w} ${text}` : text).slice(0, 300));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    track("dictation_started", { tool, lang });
    rec.start();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await run(picked);
  }

  async function run(dates: string[]) {
    if (!place || dates.length === 0) { setError(c.needDays); return; }
    setBusy(true);
    setError("");
    track("input_submitted", { tool, lang, days: dates.length, region: place.region });
    const res = await postJson<CigoResult>("/api/cigo", { lang, place, days: dates, work, turnstileToken: ts.token });
    ts.reset();
    setBusy(false);
    if (!res.ok) {
      setError(errorText(res.error, s.errors));
      track("error_shown", { tool, reason: res.error });
      return;
    }
    setResult(res.data);
    setStale(false);
    setCopied(false);
    setCopiedData(false);
    track("result_shown", {
      tool, lang, isWork: res.data.isWork, group: res.data.group,
      likely: res.data.days.filter((d) => d.verdict === "likely").length, days: res.data.days.length,
    });
  }

  /** Weather values of the chosen days as a tab-separated table: pastes as columns into Excel or Sheets. */
  async function copyData() {
    if (!result || !place) return;
    const num = (v: number | null) => (v === null ? "" : formatNumber(v, lang));
    const rows = result.days.map((d) => [formatDate(d.date, lang), num(d.rainWork), num(d.rainMaxHour), num(d.rainDay), num(d.minTempMorning), num(d.maxWind), num(d.maxTemp), num(d.maxApparent), c.verdict[d.verdict]].join("\t"));
    const text = [`${place.name}${place.province && place.province !== place.name ? ` (${place.province})` : ""}${place.region ? `, ${place.region}` : ""}`, c.dataColumns.join("\t"), ...rows, c.dataSource].join("\n");
    try { await navigator.clipboard.writeText(text); setCopiedData(true); track("weather_data_copied", { tool, days: result.days.length }); } catch { setCopiedData(false); }
  }

  async function copy() {
    if (!result) return;
    try { await navigator.clipboard.writeText(result.report); setCopied(true); } catch { setCopied(false); }
  }

  const n = (v: number | null, unit: string) => (v === null ? "–" : `${formatNumber(v, lang)} ${unit}`);
  const monthShort = (iso: string) => new Intl.DateTimeFormat(lang, { month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`)).replace(/\.$/, "");
  const longDate = (iso: string) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
  const rangeLabel = days?.length ? fill(c.range, { from: longDate(days[0].date), to: longDate(days[days.length - 1].date), year: days[days.length - 1].date.slice(0, 4) }) : "";
  const threshold = result ? RAIN_THRESHOLDS[result.group].likely : LOWEST_RAIN_THRESHOLD;
  // Calendar grid starts on Monday: empty cells before the first day.
  const lead = days?.length ? (new Date(`${days[0].date}T12:00:00Z`).getUTCDay() + 6) % 7 : 0;
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(lang, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 10, 2 + i))));
  const deadline = picked.length ? filingDeadline(picked[0]) : null;
  const weak = result && !stale ? result.days.filter((d) => d.verdict === "unlikely") : [];

  return (
    <>
      <ToolTitle title={c.title} lead={c.lead} />

      <form className="tool-form" onSubmit={submit}>
        <label htmlFor="cigo-place">{c.step1}</label>
        <div className="suggest">
          <input id="cigo-place" autoComplete="off" placeholder={c.placePlaceholder} value={query} onChange={(e) => setQuery(e.target.value)} />
          {places && (
            <ul role="listbox">
              {places.length === 0 && <li className="muted">{c.noPlaces}</li>}
              {places.map((p, i) => (
                <li key={i}>
                  <button type="button" onClick={() => choose(p)}>
                    <strong>{p.name}</strong> <span className="muted">{[p.province, p.region].filter(Boolean).join(", ")}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="place-chips" role="group" aria-label={c.step1}>
          {(place && !PRESETS.some((p) => samePlace(place, p)) ? [place, ...PRESETS] : PRESETS).map((p) => {
            const on = samePlace(place, p);
            return (
              <button type="button" key={`${p.latitude},${p.longitude}`} className={on ? "on" : ""} aria-pressed={on} onClick={() => { if (!on) void choose(p); }}>
                <PinIcon />{p.name}
              </button>
            );
          })}
        </div>

        {place && days && (
          <>
            <label>{c.step2}</label>
            <p className="hint">{result ? fill(c.step2HintGroup, { mm: formatNumber(threshold, lang) }) : c.step2Hint}</p>
            <div className="cal-box">
              <p className="cal-range"><CalIcon />{rangeLabel}</p>
              <div className="cal" role="group" aria-label={c.step2}>
                {weekdays.map((w) => <span key={w} className="cal-wd" aria-hidden="true">{w}</span>)}
                {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} aria-hidden="true" />)}
                {days.map((d, i) => {
                  const on = picked.includes(d.date);
                  const hot = result ? result.days.find((j) => j.date === d.date)?.verdict === "likely" || isEvent(d) : d.highlight;
                  const kinds: WxKind[] = [];
                  if (d.rainWork > 0) kinds.push("rain");
                  if (d.minTempMorning !== null && d.minTempMorning <= FROST_C.likely) kinds.push("frost");
                  if (d.maxWind !== null && d.maxWind >= WIND_KN.likely) kinds.push("wind");
                  if (Math.max(d.maxTemp ?? -99, d.maxApparent ?? -99) > HEAT_C.likely) kinds.push("heat");
                  const day = Number(d.date.slice(8, 10));
                  const showMonth = i === 0 || day === 1;
                  return (
                    <button type="button" key={d.date} className={`cal-day${on ? " on" : ""}${hot ? " hot" : ""}${d.today ? " today" : ""}`}
                            onClick={() => toggle(d.date)} aria-pressed={on}
                            aria-label={`${formatDate(d.date, lang)}${d.today ? ` (${c.today})` : ""}: ${n(d.rainWork, "mm")}`}
                            title={`${formatDate(d.date, lang)}: ${n(d.rainWork, "mm")}${d.minTempMorning !== null ? ` · ${n(d.minTempMorning, "°C")}` : ""}${d.today ? ` · ${c.todayNote}` : ""}`}>
                      <span className="cal-date">{day}{showMonth && <span className="cal-month">{monthShort(d.date)}</span>}{d.today && <span className="cal-today">{c.today}</span>}</span>
                      <span className="cal-icons">{kinds.slice(0, 2).map((k) => <WxIcon key={k} kind={k} />)}</span>
                      <span className="cal-mm">{d.rainWork > 0 && <>{formatNumber(d.rainWork, lang)}<span className="cal-unit"> mm</span></>}</span>
                      <span className="cal-check" aria-hidden="true">{on && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>}</span>
                    </button>
                  );
                })}
              </div>
              <ul className="cal-legend">
                <li><span className="cal-sw" />{fill(c.legendOver, { mm: formatNumber(threshold, lang) })}</li>
                <li><span className="cal-sw on"><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg></span>{c.legendPicked}</li>
                <li><WxIcon kind="rain" />{c.legendRain}</li>
                <li><WxIcon kind="frost" />{c.legendFrost}</li>
                <li><WxIcon kind="wind" />{c.legendWind}</li>
                <li><WxIcon kind="heat" />{c.legendHeat}</li>
              </ul>
            </div>
            {eventDays.length === 0 && <p className="hint">{c.noCandidates}</p>}
            <div className="cal-bar">
              <p className={`cal-count${picked.length ? " has" : ""}`} aria-live="polite">
                <strong>{picked.length}</strong> {c.selected}
                {deadline && <span>{fill(c.deadline, { date: formatDate(deadline, lang) })}</span>}
              </p>
              {eventDays.length > 1 && (
                <button type="button" className="cal-all" onClick={pickAll}>
                  {allPicked ? c.clearAll : fill(c.selectAll, { n: Math.min(eventDays.length, MAX_DAYS) })}
                </button>
              )}
            </div>
            {picked.some((p) => days.find((d) => d.date === p)?.today) && <p className="hint">{c.todayNote}</p>}
            {picked.length > 0 && <p className="note-box">{c.honestDays}</p>}

            <label htmlFor="cigo-work">{c.step3}</label>
            <p className="hint">{c.step3Hint}</p>
            <div className="work-examples">
              {c.workExamples.map((ex) => (
                <button type="button" key={ex} onClick={() => { setWork(ex); if (result) setStale(true); }}>{ex}</button>
              ))}
            </div>
            <textarea id="cigo-work" rows={3} maxLength={300} minLength={3} required placeholder={c.workPlaceholder} value={work}
                      onChange={(e) => { setWork(e.target.value); if (result) setStale(true); }} />
            {canDictate && (
              <div className="dictate">
                <button type="button" className={listening ? "selected" : ""} onClick={dictate}>{listening ? c.listening : `🎙 ${c.dictate}`}</button>
                <span className="hint">{c.dictateNote}</span>
              </div>
            )}
            {ts.error && <p className="error">{s.errors.bot}</p>}
            <button className="primary" disabled={busy || !ts.token || picked.length === 0 || work.trim().length < 3}>{busy ? c.loading : result ? c.recheck : c.submit}</button>
          </>
        )}
        {/* Turnstile renders once on mount, so its box must exist before the place is chosen. */}
        <div ref={ts.ref} style={{ marginTop: 12 }} />
        {error && <p className="error">{error}</p>}
        <p className="hint">{c.noLegalAdvice}</p>
      </form>

      {result && (
        <section className={`card${stale ? " is-stale" : ""}`}>
          {stale && (
            <div className="stale-note no-print">
              <p>{c.stale}</p>
              <button type="button" disabled={busy || !ts.token || picked.length === 0 || work.trim().length < 3} onClick={() => void run(picked)}>
                <Icon name="refresh" /><span>{busy ? c.loading : c.recheck}</span>
              </button>
            </div>
          )}
          {!result.isWork ? (
            <><p>{c.notWork}</p><p>{result.summary}</p></>
          ) : (
            <>
              <div className="screen-only">
              <h2>{c.resultTitle}</h2>
              <p className="recognised">
                <span className="muted">{c.recognised}:</span> {result.phase}
                <br /><span className="muted">{c.group[result.group]} · {fill(c.threshold, { mm: formatNumber(RAIN_THRESHOLDS[result.group].likely, lang) })}
                {result.workers ? ` · ${fill(c.workers, { n: result.workers })}` : ""}</span>
              </p>
              {result.days.map((d) => (
                <div key={d.date} className={`verdict ${d.verdict}`}>
                  <div className="verdict-top">
                    <strong>{formatDate(d.date, lang)}</strong>
                    <span className="badge">{c.verdict[d.verdict]}{d.events.length ? ` · ${d.events.map((e) => c.event[e]).join(", ")}` : ""}</span>
                  </div>
                  <dl className="stats">
                    <div><dt>{c.rainWork}</dt><dd>{n(d.rainWork, "mm")}</dd></div>
                    <div><dt>{c.wettestHour}</dt><dd>{n(d.rainMaxHour, "mm")}</dd></div>
                    <div><dt>{c.minMorning}</dt><dd>{n(d.minTempMorning, "°C")}</dd></div>
                    <div><dt>{c.wind}</dt><dd>{n(d.maxWind, "kn")}</dd></div>
                  </dl>
                </div>
              ))}
              {weak.length > 0 && (
                <button type="button" className="drop-weak" disabled={busy || !ts.token}
                        onClick={() => { const keep = result.days.filter((d) => d.verdict !== "unlikely").map((d) => d.date); setPicked(keep); track("weak_days_dropped", { tool, dropped: weak.length }); void run(keep); }}>
                  <Icon name="refresh" /><span>{fill(c.dropWeak, { n: weak.length })}</span>
                </button>
              )}
              <p className="summary">{result.summary}</p>
              <p className="hint">{fill(c.deadline, { date: formatDate(filingDeadline(result.days[0].date), lang) })}</p>
              <p className="hint">{c.modelNote}</p>

              <h2 style={{ marginTop: 32 }}>{c.reportTitle}</h2>
              <p className="hint">{c.fillIn}</p>
              </div>
              <Gate lang={lang} tool={tool} country="IT" trade={result.trade} sizeBucket="unknown"
                    resultText={result.resultText} resultSig={result.resultSig} siteKey={siteKey}>
                <article className="doc">
                  <ReportView report={result.report} />
                  <WeatherAnnex days={result.days} />
                </article>
                {!stale && (
                  <ActionBar actions={[
                    { icon: "download", label: c.print, onClick: printReport, primary: true },
                    { icon: copied ? "check" : "copy", label: copied ? c.copied : c.copy, onClick: copy },
                    { icon: copiedData ? "check" : "table", label: copiedData ? c.copiedData : c.copyData, onClick: copyData },
                    { icon: "share", label: c.share, onClick: () => { track("report_shared", { tool }); void shareText(c.consultantSubject, result.report); } },
                  ]} />
                )}
              </Gate>
              <p className="hint screen-only">{c.sources}</p>
            </>
          )}
        </section>
      )}
    </>
  );
}

function Text({ parts }: { parts: Inline[] }) {
  return <>{parts.map((p, i) => (p.fillIn ? <mark key={i} className="fill-in">{p.text}</mark> : <span key={i}>{p.text}</span>))}</>;
}

/** The Italian report as a structured document: title, sections, one row per day, fields to fill in. */
function ReportView({ report }: { report: string }) {
  return (
    <>
      {reportBlocks(report).map((b, i) => {
        if (b.kind === "title") return <h3 key={i} className="doc-title">{b.text}</h3>;
        if (b.kind === "heading") return <h4 key={i}>{b.text}</h4>;
        if (b.kind === "day") return <p key={i} className="doc-day"><strong>{b.date}</strong><span><Text parts={b.rest} /></span></p>;
        return <p key={i}>{b.lines.map((l, j) => <span key={j}>{j > 0 && <br />}<Text parts={l} /></span>)}</p>;
      })}
    </>
  );
}

const it1 = (v: number | null, unit: string) => (v === null ? "–" : `${formatNumber(v, "it")} ${unit}`);

/** Weather values per day in Italian, attached to the report so INPS and the consultant see the figures. */
function WeatherAnnex({ days }: { days: JudgedDay[] }) {
  return (
    <section className="annex">
      <h4>ALLEGATO: DATI METEO PER GIORNATA</h4>
      <table>
        <thead>
          <tr><th>Data</th><th>Pioggia 07–17</th><th>Ora più piovosa</th><th>Pioggia 24 h</th><th>Minima 07–10</th><th>Vento max</th></tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <td>{formatDate(d.date, "it")}</td><td>{it1(d.rainWork, "mm")}</td><td>{it1(d.rainMaxHour, "mm")}</td>
              <td>{it1(d.rainDay, "mm")}</td><td>{it1(d.minTempMorning, "°C")}</td><td>{it1(d.maxWind, "nodi")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="annex-note">Fonte: modello meteorologico Open-Meteo, valori orari ora locale (Europe/Rome). L'INPS acquisisce autonomamente i propri bollettini meteorologici.</p>
    </section>
  );
}

function PinIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></svg>;
}

function CalIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>;
}

type WxKind = "rain" | "frost" | "wind" | "heat";

/** Small weather icons on a 24px grid, drawn in the current text colour. */
function WxIcon({ kind }: { kind: WxKind }) {
  const paths: Record<WxKind, React.ReactNode> = {
    rain: <path d="M12 3s6 6.4 6 10.5A6 6 0 0 1 6 13.5C6 9.4 12 3 12 3Z" />,
    frost: <><path d="M12 2v20M4.2 6.5l15.6 11M4.2 17.5l15.6-11" /><path d="m9 4 3 2 3-2M9 20l3-2 3 2" /></>,
    wind: <><path d="M3 8h11a3 3 0 1 0-3-3" /><path d="M3 12h16a3 3 0 1 1-3 3" /><path d="M3 16h7" /></>,
    heat: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  };
  return (
    <svg className={`wx wx-${kind}`} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[kind]}
    </svg>
  );
}
