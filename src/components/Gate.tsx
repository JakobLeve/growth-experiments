import { useEffect, useState, type ReactNode } from "react";
import { t } from "../i18n/strings";
import type { Country, Lang, Tool } from "../i18n/routes";
import { distinctId, track, utm } from "../client/analytics";
import { errorText, postJson } from "../client/api";
import { useTurnstile } from "../client/useTurnstile";
import type { SizeBucket } from "../lib/sizeBucket";
import { contactHref } from "../config";

/** Tool names for the mail subject, the same in every language. */
const TOOL_NAMES: Record<Tool, string> = { quote_check: "Quote check", payment_reminder: "Payment reminder", cigo_report: "CIGO report", verifactu_check: "VeriFactu check" };

export function Gate(props: {
  lang: Lang; tool: Tool; country: Country; trade: string | null; sizeBucket: SizeBucket;
  /** Result text and signature exactly as the server returned them. */
  resultText: string; resultSig: string; siteKey: string;
  onUnlocked?: () => void; children: ReactNode;
}) {
  const strings = t(props.lang);
  const s = strings.gate;
  const ts = useTurnstile(props.siteKey);
  const [unlocked, setUnlocked] = useState(false);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    track("gate_viewed", { tool: props.tool, lang: props.lang });
  }, []);

  if (unlocked) {
    const c = strings.contact;
    return (
      <>
        {props.children}
        {/* Next funnel step after the email: a conversation, not another form. */}
        <aside className="contact-cta no-print">
          <h2>{c.title}</h2>
          <p>{c.text}</p>
          <a className="contact-button" href={contactHref(`${strings.common.contactSubject}: ${TOOL_NAMES[props.tool]}`)}
             onClick={() => track("contact_clicked", { tool: props.tool, lang: props.lang, place: "after_unlock" })}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
            <span>{c.button}</span>
          </a>
        </aside>
      </>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(s.error);
      return;
    }
    setBusy(true);
    setError("");
    try {
      track("email_submitted", { tool: props.tool, lang: props.lang, consent });
      const trade = props.trade?.trim().slice(0, 60) || null;
      const r = await postJson<{ ok: true; forwarded: boolean }>("/api/unlock", {
        email, consentMarketing: consent, lang: props.lang, tool: props.tool, country: props.country,
        trade, sizeBucket: props.sizeBucket, resultText: props.resultText, resultSig: props.resultSig,
        ...utm(), distinctId: distinctId().slice(0, 100), turnstileToken: ts.token,
      });
      ts.reset();
      if (!r.ok) {
        setError(errorText(r.error, strings.errors));
        track("error_shown", { tool: props.tool, reason: r.error, step: "unlock" });
        return;
      }
      track("result_unlocked", { tool: props.tool, lang: props.lang, forwarded: r.data.forwarded });
      setUnlocked(true);
      props.onUnlocked?.();
    } catch {
      setError(strings.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="locked">
      <div className="blurred" aria-hidden="true">{props.children}</div>
      <div className="overlay">
        <form className="card gate-form" onSubmit={submit}>
          <h2>{s.title}</h2>
          <p>{s.text}</p>
          <input type="email" required placeholder={s.placeholder} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          <label style={{ fontWeight: 400 }}>
            <input type="checkbox" style={{ width: "auto", marginRight: 8 }} checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            {s.consent}
          </label>
          <div ref={ts.ref} style={{ marginTop: 12 }} />
          {ts.error && <p className="error">{strings.errors.bot}</p>}
          {error && <p className="error">{error}</p>}
          <button className="primary" disabled={busy || !ts.token}>{s.button}</button>
          <p style={{ fontSize: 13, color: "var(--muted)" }}>{s.note}</p>
        </form>
      </div>
    </div>
  );
}
