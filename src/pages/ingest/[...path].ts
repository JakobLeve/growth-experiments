import type { APIRoute } from "astro";

/**
 * Forwards analytics to PostHog EU under our own domain, so blockers that filter posthog.com
 * do not hide visits. Target hosts are fixed; only the path comes from the request.
 * Used by the tool pages and by the presentation (cross-origin, so CORS headers pass through).
 */
export const prerender = false;

const API_HOST = "eu.i.posthog.com";
const ASSET_HOST = "eu-assets.i.posthog.com";
// fetch() already decoded the body, so these would describe the wrong bytes.
const DROP = new Set(["content-encoding", "content-length", "transfer-encoding", "set-cookie"]);

const forward: APIRoute = async ({ request, params }) => {
  const path = params.path ?? "";
  const url = new URL(request.url);
  const host = path.startsWith("static/") ? ASSET_HOST : API_HOST;
  const target = `https://${host}/${path}${url.search}`;

  const headers = new Headers(request.headers);
  headers.delete("cookie");
  headers.delete("host");
  const ip = request.headers.get("cf-connecting-ip");
  if (ip) headers.set("x-forwarded-for", ip); // keeps PostHog's country/city lookup working as before the proxy

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const res = await fetch(target, { method: request.method, headers, body: hasBody ? await request.arrayBuffer() : undefined });

  const out = new Headers();
  res.headers.forEach((v, k) => { if (!DROP.has(k.toLowerCase())) out.set(k, v); });
  return new Response(res.body, { status: res.status, headers: out });
};

export const GET = forward;
export const POST = forward;
export const OPTIONS = forward;
