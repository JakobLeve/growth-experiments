import { TRIAL_URLS } from "../../config";
import { TOOLS, type Lang, type Tool } from "../../i18n/routes";
import { t } from "../../i18n/strings";
import type { Deps } from "../deps";

export interface TrialParams { lang: Lang; tool: Tool; distinctId: string; target: string }
export interface TrialResponse { status: number; headers: Record<string, string>; body: string | null }

export function trialParams(url: URL): TrialParams {
  const rawLang = url.searchParams.get("lang");
  const lang: Lang = rawLang === "it" || rawLang === "es" || rawLang === "de" ? rawLang : "en";
  const rawTool = url.searchParams.get("tool");
  const tool: Tool = TOOLS.includes(rawTool as Tool) ? (rawTool as Tool) : "payment_reminder";
  const distinctId = (url.searchParams.get("d") || "anonymous").slice(0, 100);
  const target = new URL(TRIAL_URLS[lang]);
  target.searchParams.set("utm_source", "jakob-prototype");
  target.searchParams.set("utm_campaign", tool);
  return { lang, tool, distinctId, target: target.toString() };
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Link scanners and prefetchers send GET or HEAD, so those only return a page. The page's
 * script sends the POST that counts the click, then redirects.
 */
export function trialPage(p: TrialParams): string {
  const label = escapeHtml(t(p.lang).trial.continue);
  const href = escapeHtml(p.target);
  const targetJs = JSON.stringify(p.target).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="${p.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${label}</title>
</head>
<body>
<noscript><p><a href="${href}">${label}</a></p></noscript>
<script>
(function () {
  var target = ${targetJs};
  var done = false;
  function go() { if (!done) { done = true; location.replace(target); } }
  setTimeout(go, 1500);
  fetch(location.href, { method: "POST", keepalive: true, credentials: "omit" }).then(go, go);
})();
</script>
</body>
</html>`;
}

const HTML_HEADERS = { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" };

export async function handleTrial(method: string, url: URL, deps: Deps): Promise<TrialResponse> {
  const p = trialParams(url);
  if (method === "GET") return { status: 200, headers: HTML_HEADERS, body: trialPage(p) };
  if (method === "HEAD") return { status: 200, headers: HTML_HEADERS, body: null };
  if (method === "POST") {
    await deps.capture("followup_clicked", p.distinctId, { lang: p.lang, tool: p.tool });
    return { status: 204, headers: { "cache-control": "no-store" }, body: null };
  }
  return { status: 405, headers: { allow: "GET, HEAD, POST" }, body: null };
}
