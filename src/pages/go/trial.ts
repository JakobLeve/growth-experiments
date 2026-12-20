import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { buildDeps, type WorkerEnv } from "../../server/deps";
import { logError } from "../../server/http";
import { handleTrial, trialParams } from "../../server/trial/handler";

export const prerender = false;

const respond: APIRoute = async ({ request }) => {
  const url = new URL(request.url);
  try {
    const r = await handleTrial(request.method, url, buildDeps(env as unknown as WorkerEnv));
    return new Response(r.body, { status: r.status, headers: r.headers });
  } catch (err) {
    logError("trial", err);
    // The visitor still reaches the signup page even when counting fails.
    return request.method === "POST" ? new Response(null, { status: 204 }) : Response.redirect(trialParams(url).target, 302);
  }
};

export const GET = respond;
export const HEAD = respond;
export const POST = respond;
