import type { Lang, Tool } from "./routes";

/** The case study page exists in German and English; Italian and Spanish link to the English one. */
export type CaseLang = "de" | "en";
export const CASE_LANGS: CaseLang[] = ["en", "de"];
export const caseStudyPath = (lang: Lang): string => `/${lang === "de" ? "de" : "en"}/case-study`;

/** Public repository of this site. Works once the repository is published. */
export const REPO_URL = "https://github.com/JakobLeve/growth-experiments";

/** Logo files in public/presentation/assets/logos (Simple Icons, CC0; Open-Meteo from open-meteo.com). */
export type Logo = "astro" | "claude" | "cloudflare" | "cloudflareworkers" | "github" | "hubspot" | "n8n" | "open-meteo" | "posthog" | "react" | "resend";
export type ToolIcon = "quote" | "rain" | "invoice" | "letter";

export interface CaseTool {
  tool: Tool; icon: ToolIcon; name: string;
  /** Country names; shown as flags where `flags` is set, otherwise as text. */
  where: string; flags?: ("it" | "es")[]; what: string;
  /** Channel and budget of the smallest real test. */
  channel?: string;
  /** Target lead rate and kill rate; both left out for a stopped tool. */
  target?: string; kill?: string;
}

/** One box in the flow diagram: logo, title, text. A `code` part is shown in monospace after the text. */
export interface FlowNode { logo: Logo; title: string; text: string; code?: string }

export interface CaseStudy {
  metaTitle: string; kicker: string; title: string; intro: string;
  links: { slides: string; code: string };
  toolsTitle: string; toolsNote: string; targetLabel: string; killLabel: string; stopped: string;
  tools: CaseTool[];
  pipeTitle: string; flow: FlowNode[]; fan: FlowNode[];
  stackTitle: string; stack: { logo: Logo; name: string; text: string }[];
  ghCaption: string; deploy: [string, string, string]; logoCredit: string;
}

const en: CaseStudy = {
  metaTitle: "Paperwork for an email: a GTM growth case study",
  kicker: "GTM growth · lead generation",
  title: "Paperwork for an email",
  intro: "Three growth experiments with one goal: qualified leads for a construction software company (anonymised). Free AI tools take paperwork off trade businesses in Italy and Spain. The answer is free, the finished document costs an email address.",
  links: { slides: "Presentation (10 slides)", code: "Code on GitHub" },
  toolsTitle: "Experiments and lead targets",
  toolsNote: "Lead rate: share of users with a result who leave their email. Set before launch, not measured yet.",
  targetLabel: "lead rate", killLabel: "stop below", stopped: "stopped",
  tools: [
    { tool: "quote_check", icon: "quote", name: "Quote check", where: "Italy and Spain", flags: ["it", "es"], what: "Upload a photo of a quote, get a score and concrete fixes.", channel: "WhatsApp and trade groups, €0", target: "25 %", kill: "10 %" },
    { tool: "cigo_report", icon: "rain", name: "CIGO report", where: "Italy", flags: ["it"], what: "Short-time work due to weather: checks the days against the official thresholds and drafts the report.", channel: "Search ads, €300 in 3 weeks", target: "25 %", kill: "10 %" },
    { tool: "verifactu_check", icon: "invoice", name: "VeriFactu check", where: "Spain", flags: ["es"], what: "Tells you whether and from when the new invoicing software duty applies.", channel: "Search ads, €300 in 2 weeks", target: "20 %", kill: "8 %" },
    { tool: "payment_reminder", icon: "letter", name: "Payment reminder", where: "built, then stopped", what: "Any chatbot writes the same letter, and late payment is far from what the product sells." },
  ],
  pipeTitle: "From tool to CRM",
  flow: [
    { logo: "astro", title: "Tool page", text: "Astro and React, 4 languages. Free part shown, rest blurred." },
    { logo: "claude", title: "Worker /api/…", text: "Bot check and rate limit. Claude writes the result, the server signs it." },
    { logo: "cloudflareworkers", title: "/api/unlock", text: "Email and consent. Only a signed result goes further." },
    { logo: "n8n", title: "n8n webhook", text: "Normalise, then fan out." },
  ],
  fan: [
    { logo: "hubspot", title: "HubSpot contact", text: "with tool, country, trade" },
    { logo: "resend", title: "Resend", text: "result by mail" },
    { logo: "posthog", title: "PostHog", text: "event", code: "lead_created" },
    { logo: "resend", title: "Notification", text: "new lead mail to me" },
  ],
  stackTitle: "The stack",
  stack: [
    { logo: "claude", name: "Claude Sonnet 5.5", text: "reads photos and text, writes IT / ES" },
    { logo: "claude", name: "Claude Code", text: "wrote the code with me" },
    { logo: "astro", name: "Astro", text: "pages in 4 languages" },
    { logo: "react", name: "React", text: "interactive tool parts" },
    { logo: "cloudflareworkers", name: "Cloudflare Workers", text: "hosting and API" },
    { logo: "cloudflare", name: "Turnstile + KV", text: "bot check, rate limit" },
    { logo: "n8n", name: "n8n", text: "self-hosted lead routing" },
    { logo: "hubspot", name: "HubSpot", text: "free CRM" },
    { logo: "resend", name: "Resend", text: "result and notification mails" },
    { logo: "posthog", name: "PostHog", text: "funnel per tool" },
    { logo: "open-meteo", name: "Open-Meteo", text: "weather data for CIGO" },
    { logo: "github", name: "GitHub", text: "repo, deploy on merge" },
  ],
  ghCaption: "My GitHub activity, September to November 2026, all repositories.",
  deploy: ["merge to main", "Cloudflare build", "live"],
  logoCredit: "Logos: Simple Icons (CC0); Open-Meteo from open-meteo.com.",
};

const de: CaseStudy = {
  metaTitle: "Büroarbeit gegen E-Mail: eine GTM-Growth-Fallstudie",
  kicker: "GTM Growth · Leadgenerierung",
  title: "Büroarbeit gegen E-Mail",
  intro: "Drei Growth-Experimente mit einem Ziel: qualifizierte Leads für einen Anbieter von Bausoftware (anonymisiert). Kostenlose KI-Werkzeuge nehmen Handwerksbetrieben in Italien und Spanien Büroarbeit ab. Die Antwort ist frei, das fertige Dokument kostet eine E-Mail-Adresse.",
  links: { slides: "Präsentation (10 Folien, Englisch)", code: "Code auf GitHub" },
  toolsTitle: "Experimente und Lead-Ziele",
  toolsNote: "Lead-Quote: Anteil der Nutzer mit Ergebnis, die ihre E-Mail eingeben. Vor dem Start festgelegt, noch nicht gemessen.",
  targetLabel: "Lead-Quote", killLabel: "Abbruch unter", stopped: "gestoppt",
  tools: [
    { tool: "quote_check", icon: "quote", name: "Angebots-Check", where: "Italien und Spanien", flags: ["it", "es"], what: "Foto vom Angebot hochladen, Note und konkrete Verbesserungen bekommen.", channel: "WhatsApp und Gruppen, 0 €", target: "25 %", kill: "10 %" },
    { tool: "cigo_report", icon: "rain", name: "CIGO-Bericht", where: "Italien", flags: ["it"], what: "Kurzarbeit wegen Wetter: prüft die Tage gegen die amtlichen Grenzwerte und schreibt den Bericht.", channel: "Suchanzeigen, 300 € in 3 Wochen", target: "25 %", kill: "10 %" },
    { tool: "verifactu_check", icon: "invoice", name: "VeriFactu-Check", where: "Spanien", flags: ["es"], what: "Sagt, ob und ab wann die neue Pflicht für Rechnungssoftware gilt.", channel: "Suchanzeigen, 300 € in 2 Wochen", target: "20 %", kill: "8 %" },
    { tool: "payment_reminder", icon: "letter", name: "Mahnbrief", where: "gebaut, dann gestoppt", what: "Jeder Chatbot schreibt denselben Brief, und Zahlungsverzug liegt weit weg von dem, was das Produkt verkauft." },
  ],
  pipeTitle: "Vom Werkzeug ins CRM",
  flow: [
    { logo: "astro", title: "Werkzeugseite", text: "Astro und React, 4 Sprachen. Freier Teil sichtbar, der Rest unscharf." },
    { logo: "claude", title: "Worker /api/…", text: "Bot-Schutz und Begrenzung der Anfragen. Claude schreibt, der Server signiert." },
    { logo: "cloudflareworkers", title: "/api/unlock", text: "E-Mail und Einwilligung. Nur ein signiertes Ergebnis geht weiter." },
    { logo: "n8n", title: "n8n-Webhook", text: "Daten vereinheitlichen, dann verteilen." },
  ],
  fan: [
    { logo: "hubspot", title: "HubSpot-Kontakt", text: "mit Werkzeug, Land, Gewerk" },
    { logo: "resend", title: "Resend", text: "Ergebnis per Mail" },
    { logo: "posthog", title: "PostHog", text: "Ereignis", code: "lead_created" },
    { logo: "resend", title: "Benachrichtigung", text: "Mail über neuen Lead an mich" },
  ],
  stackTitle: "Der Stack",
  stack: [
    { logo: "claude", name: "Claude Sonnet 5.5", text: "liest Fotos und Text, schreibt IT / ES" },
    { logo: "claude", name: "Claude Code", text: "hat den Code mit mir geschrieben" },
    { logo: "astro", name: "Astro", text: "Seiten in 4 Sprachen" },
    { logo: "react", name: "React", text: "interaktive Teile der Werkzeuge" },
    { logo: "cloudflareworkers", name: "Cloudflare Workers", text: "Hosting und Schnittstelle" },
    { logo: "cloudflare", name: "Turnstile + KV", text: "Bot-Schutz, Begrenzung der Anfragen" },
    { logo: "n8n", name: "n8n", text: "eigener Server, verteilt die Leads" },
    { logo: "hubspot", name: "HubSpot", text: "kostenloses CRM" },
    { logo: "resend", name: "Resend", text: "Ergebnis- und Hinweismails" },
    { logo: "posthog", name: "PostHog", text: "Trichter je Werkzeug" },
    { logo: "open-meteo", name: "Open-Meteo", text: "Wetterdaten für CIGO" },
    { logo: "github", name: "GitHub", text: "Repo, Ausrollen beim Merge" },
  ],
  ghCaption: "Meine GitHub-Aktivität von September bis November 2026, alle Repos.",
  deploy: ["Merge in main", "Cloudflare-Build", "live"],
  logoCredit: "Logos: Simple Icons (CC0); Open-Meteo von open-meteo.com.",
};

export const CASE_STUDY: Record<CaseLang, CaseStudy> = { en, de };
