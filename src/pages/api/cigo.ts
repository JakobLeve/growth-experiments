import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { buildDeps, type WorkerEnv } from "../../server/deps";
import { logError } from "../../server/http";
import { handleCigo } from "../../server/cigo/handler";
import { makeWeatherClient } from "../../server/cigo/weather";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const body = await request.json().catch(() => null);
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  try {
    const result = await handleCigo(body, ip, buildDeps(env as unknown as WorkerEnv), makeWeatherClient());
    return Response.json(result.body, { status: result.status });
  } catch (err) {
    logError("cigo", err);
    return Response.json({ error: "generic" }, { status: 500 });
  }
};
