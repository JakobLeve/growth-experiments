import posthog from "posthog-js";

let started = false;

/** Local previews must not pollute the real funnel numbers. */
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];
const INTERNAL_KEY = "jl_internal";

/**
 * Own visits stay out of the numbers: open any page once with ?intern=1 and this browser is
 * excluded until ?intern=0. Kept in localStorage because it must outlive the session.
 */
function isInternal(): boolean {
  try {
    const flag = new URLSearchParams(location.search).get("intern");
    if (flag === "1") localStorage.setItem(INTERNAL_KEY, "1");
    if (flag === "0") localStorage.removeItem(INTERNAL_KEY);
    return localStorage.getItem(INTERNAL_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * host is our own /ingest path (proxied to PostHog EU, so ad blockers that block posthog.com
 * do not hide visits). sessionStorage keeps one id per browser tab session without cookies,
 * so a visit from the presentation to several tool pages counts as one path.
 */
export function initAnalytics(key: string, host: string): void {
  if (started || !key || LOCAL_HOSTS.includes(location.hostname) || isInternal()) return;
  posthog.init(key, {
    api_host: host,
    ui_host: "https://eu.posthog.com",
    persistence: "sessionStorage",
    person_profiles: "identified_only",
    capture_pageview: true,
    autocapture: false,
    disable_session_recording: true,
  });
  // utm values from the first page of the session go on every later event too.
  const { utmSource, utmCampaign } = utm();
  if (utmSource || utmCampaign) posthog.register({ utm_source: utmSource, utm_campaign: utmCampaign });
  started = true;
}

export function track(event: string, props: Record<string, unknown> = {}): void {
  if (started) posthog.capture(event, props);
}

export function distinctId(): string {
  return started ? posthog.get_distinct_id() : "anonymous";
}

const clamp = (v: string | null) => (v ? v.slice(0, 100) : null);

/** utm values from the URL, kept for the session when storage is available, at most 100 characters each. */
export function utm(): { utmSource: string | null; utmCampaign: string | null } {
  const params = new URLSearchParams(location.search);
  const fromUrl = { utm_source: params.get("utm_source"), utm_campaign: params.get("utm_campaign") };
  let stored: typeof fromUrl = { utm_source: null, utm_campaign: null };
  try {
    for (const key of ["utm_source", "utm_campaign"] as const) {
      const v = fromUrl[key];
      if (v) sessionStorage.setItem(key, v);
    }
    stored = { utm_source: sessionStorage.getItem("utm_source"), utm_campaign: sessionStorage.getItem("utm_campaign") };
  } catch {
    // Storage blocked (private mode, strict settings): use the URL only.
  }
  return { utmSource: clamp(fromUrl.utm_source ?? stored.utm_source), utmCampaign: clamp(fromUrl.utm_campaign ?? stored.utm_campaign) };
}
