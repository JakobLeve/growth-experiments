import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { buildDeps, type WorkerEnv } from "../../server/deps";
import { logError } from "../../server/http";
import { handleUnlock } from "../../server/unlock/handler";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const body = await request.json().catch(() => null);
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  try {
    const result = await handleUnlock(body, ip, buildDeps(env as unknown as WorkerEnv));
    return Response.json(result.body, { status: result.status });
  } catch (err) {
    logError("unlock", err);
    return Response.json({ error: "generic" }, { status: 500 });
  }
};
