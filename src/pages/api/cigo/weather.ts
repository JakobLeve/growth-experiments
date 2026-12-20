import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { buildDeps, type WorkerEnv } from "../../../server/deps";
import { logError } from "../../../server/http";
import { handleWeather } from "../../../server/cigo/handler";
import { makeWeatherClient } from "../../../server/cigo/weather";

export const prerender = false;

export const GET: APIRoute = async ({ request, url }) => {
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  try {
    const r = await handleWeather(url.searchParams.get("lat"), url.searchParams.get("lon"), ip, buildDeps(env as unknown as WorkerEnv), makeWeatherClient());
    return Response.json(r.body, { status: r.status });
  } catch (err) {
    logError("cigo_weather", err);
    return Response.json({ error: "generic" }, { status: 500 });
  }
};
