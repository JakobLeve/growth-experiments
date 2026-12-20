import { useState } from "react";
import { t } from "../i18n/strings";
import { HOME_STRINGS } from "../i18n/homeStrings";
import { defaultCountry, type Country, type Lang } from "../i18n/routes";
import { track } from "../client/analytics";
import { errorText, postJson } from "../client/api";
import { useTurnstile } from "../client/useTurnstile";
import { parseAmount } from "../lib/amount";
import { fill, formatDate, formatMoney as money } from "../lib/format";
import { sizeBucketFromAmount } from "../lib/sizeBucket";
import { ActionBar } from "./ActionBar";
import { Gate } from "./Gate";
import { ToolTitle } from "./ToolTitle";
import { Segmented } from "./Segmented";

interface InterestResult { daysOverdue: number; interest: number; flatFee: number; total: number; fullyCovered: boolean; coveredFrom: string | null; coveredTo: string | null }
interface ReminderResult { interest: InterestResult; subject: string; letter: string; whatsapp: string; explanation: string; resultText: string; resultSig: string }

export default function ReminderApp({ lang, siteKey }: { lang: Lang; siteKey: string }) {
  const s = t(lang);
  const r = s.reminder;
  const killed = { ...HOME_STRINGS[lang].reminderKilled, tag: HOME_STRINGS[lang].ended };
  const ts = useTurnstile(siteKey);
  // No country question: the letter is not tied to Italy or Spain. Interest rates still come from the language's default table.
  const country: Country = defaultCountry(lang);
  const [customerType, setCustomerType] = useState<"business" | "private">("business");
  const [stage, setStage] = useState<"reminder" | "dunning" | "final">("reminder");
  const [form, setForm] = useState({ amount: "", invoiceNumber: "", invoiceDate: "", dueDate: "", workDescription: "", customerName: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ReminderResult | null>(null);
  const [submittedAmount, setSubmittedAmount] = useState(0);
  const [copied, setCopied] = useState(false);
  const [started, setStarted] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!started) { setStarted(true); track("tool_started", { tool: "payment_reminder", lang }); }
    setForm({ ...form, [k]: e.target.value });
  };

  const amount = parseAmount(form.amount);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (amount === null) return;
    setBusy(true);
    setError("");
    track("input_submitted", { tool: "payment_reminder", lang, country, customerType, stage });
    const res = await postJson<ReminderResult>("/api/reminder", {
      lang, country, customerType, stage, amount,
      invoiceNumber: form.invoiceNumber, invoiceDate: form.invoiceDate, dueDate: form.dueDate,
      workDescription: form.workDescription, customerName: form.customerName || undefined, turnstileToken: ts.token,
    });
    ts.reset();
    setBusy(false);
    if (!res.ok) {
      setError(errorText(res.error, s.errors));
      track("error_shown", { tool: "payment_reminder", reason: res.error });
      return;
    }
    setResult(res.data);
    setSubmittedAmount(amount);
    track("result_shown", { tool: "payment_reminder", lang, daysOverdue: res.data.interest.daysOverdue });
  }

  async function copyLetter() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.letter);
      setCopied(true);
    } catch {
      // Clipboard blocked (insecure context, permissions): the letter stays selectable on the page.
      setCopied(false);
    }
  }

  const [firstParagraph, ...rest] = (result?.letter ?? "").split(/\n\s*\n/);

  return (
    <>
      <ToolTitle title={r.title} lead={r.lead} />
      <aside className="killed-note page-note">
        <span className="killed-tag">{killed.tag}</span>
        <strong>{killed.title}</strong>
        <p>{killed.intro}</p>
        <ol>{killed.reasons.map(([b, txt]) => <li key={b}><b>{b}</b> {txt}</li>)}</ol>
      </aside>
      <form className="tool-form" onSubmit={submit}>
        <label>{r.customerType}</label>
        <Segmented value={customerType} onChange={setCustomerType} label={r.customerType}
                   options={[["business", r.business], ["private", r.private]]} />
        <div className="row">
          <div>
            <label>{r.amount}</label>
            <input inputMode="decimal" required value={form.amount} onChange={set("amount")} aria-describedby="amount-parsed" />
            <p id="amount-parsed" style={{ fontSize: 13, color: "var(--muted)", margin: "4px 0 0" }}>
              {amount !== null ? `= ${money(amount, lang)}` : form.amount.trim() ? s.errors.invalid : "\u00a0"}
            </p>
          </div>
          <div><label>{r.invoiceNumber}</label><input required value={form.invoiceNumber} onChange={set("invoiceNumber")} /></div>
        </div>
        <div className="row">
          <div><label>{r.invoiceDate}</label><input type="date" required value={form.invoiceDate} onChange={set("invoiceDate")} /></div>
          <div><label>{r.dueDate}</label><input type="date" required value={form.dueDate} onChange={set("dueDate")} /></div>
        </div>
        <label>{r.work}</label><input required minLength={3} maxLength={300} value={form.workDescription} onChange={set("workDescription")} />
        <label>{r.customerName}</label><input maxLength={100} value={form.customerName} onChange={set("customerName")} />
        <label>{r.stage}</label>
        <Segmented value={stage} onChange={setStage} label={r.stage}
                   options={[["reminder", r.stageReminder], ["dunning", r.stageDunning], ["final", r.stageFinal]]} />
        <div ref={ts.ref} style={{ marginTop: 12 }} />
        {ts.error && <p className="error">{s.errors.bot}</p>}
        {error && <p className="error">{error}</p>}
        <button className="primary" style={{ marginTop: 16 }} disabled={busy || !ts.token || amount === null}>{busy ? r.loading : r.submit}</button>
        <p style={{ fontSize: 13, color: "var(--muted)" }}>{s.common.noLegalAdvice}</p>
      </form>

      {result && (
        <section className="card">
          {result.interest.daysOverdue === 0 ? (
            <p>{r.notOverdue}</p>
          ) : (
            <table style={{ width: "100%" }}>
              <tbody>
                <tr><td>{result.interest.daysOverdue} {r.days}</td><td /></tr>
                <tr><td>{r.interest}</td><td style={{ textAlign: "right" }}>{money(result.interest.interest, lang)}</td></tr>
                <tr><td>{r.flatFee}</td><td style={{ textAlign: "right" }}>{money(result.interest.flatFee, lang)}</td></tr>
                <tr><td><strong>{r.total}</strong></td><td style={{ textAlign: "right" }}><strong>{money(result.interest.total, lang)}</strong></td></tr>
              </tbody>
            </table>
          )}
          {result.interest.daysOverdue > 0 && (
            <p className={result.interest.fullyCovered ? undefined : "error"} style={{ fontSize: 14 }}>
              {result.interest.coveredFrom && result.interest.coveredTo
                ? fill(r.coveredPeriod, { from: formatDate(result.interest.coveredFrom, lang), to: formatDate(result.interest.coveredTo, lang) })
                : r.noRates}
            </p>
          )}
          <h2>{result.subject}</h2>
          <p className="letter">{firstParagraph}</p>
          <Gate lang={lang} tool="payment_reminder" country={country} trade={null} sizeBucket={sizeBucketFromAmount(submittedAmount)}
                resultText={result.resultText} resultSig={result.resultSig} siteKey={siteKey}>
            <p className="letter">{rest.join("\n\n")}</p>
            <h3>{r.explanation}</h3>
            <p>{result.explanation}</p>
            <ActionBar actions={[
              { icon: "download", label: r.print, primary: true, onClick: () => { track("pdf_downloaded", { tool: "payment_reminder" }); window.print(); } },
              { icon: copied ? "check" : "copy", label: copied ? r.copied : r.copy, onClick: copyLetter },
              { icon: "chat", label: r.whatsapp, href: `https://wa.me/?text=${encodeURIComponent(result.whatsapp)}`, onClick: () => track("whatsapp_shared", { tool: "payment_reminder" }) },
            ]} />
          </Gate>
        </section>
      )}
    </>
  );
}
