import { makeClaudeJson, type ClaudeJsonFn } from "./claude";
import { postToN8n } from "./n8n";
import { checkRateLimit, type KvLike } from "./rateLimit";
import { hmacHex } from "./sign";
import { verifyTurnstile } from "./turnstile";

export interface WorkerEnv {
  ANTHROPIC_API_KEY: string;
  TURNSTILE_SECRET: string;
  N8N_WEBHOOK_URL: string;
  N8N_WEBHOOK_SECRET: string;
  RESULT_SIGNING_SECRET: string;
  PUBLIC_POSTHOG_KEY: string;
  PUBLIC_POSTHOG_HOST: string;
  RATE_LIMIT: KvLike;
}

export interface Deps {
  claudeJson: ClaudeJsonFn;
  verifyTurnstile(token: string, ip: string): Promise<boolean>;
  rateLimit(scope: "ai" | "unlock" | "weather", ip: string): Promise<boolean>;
  now(): Date;
  postToN8n(payload: unknown): Promise<boolean>;
  capture(event: string, distinctId: string, properties: Record<string, unknown>): Promise<void>;
  /** HMAC-SHA256 (hex) of a result text, so /api/unlock only forwards text this server produced. */
  sign(text: string): Promise<string>;
}

const LIMITS = { ai: 10, unlock: 5, weather: 60 } as const;

export function buildDeps(env: WorkerEnv): Deps {
  return {
    claudeJson: makeClaudeJson(env.ANTHROPIC_API_KEY),
    verifyTurnstile: (token, ip) => verifyTurnstile(token, env.TURNSTILE_SECRET, ip),
    rateLimit: (scope, ip) => checkRateLimit(env.RATE_LIMIT, scope, ip, LIMITS[scope], new Date()),
    now: () => new Date(),
    postToN8n: (payload) => postToN8n(env.N8N_WEBHOOK_URL, env.N8N_WEBHOOK_SECRET, payload),
    capture: async (event, distinctId, properties) => {
      if (!env.PUBLIC_POSTHOG_KEY) return;
      await fetch(`${env.PUBLIC_POSTHOG_HOST}/capture/`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ api_key: env.PUBLIC_POSTHOG_KEY, event, distinct_id: distinctId, properties }),
      }).catch(() => undefined);
    },
    sign: (text) => hmacHex(env.RESULT_SIGNING_SECRET, text),
  };
}
