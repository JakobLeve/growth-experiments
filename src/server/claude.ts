import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

export const MODEL = "claude-sonnet-5-5";
export type Effort = "low" | "medium" | "high";
export type UserBlock =
  | { type: "text"; text: string }
  | { type: "image"; source: { type: "base64"; media_type: "image/jpeg"; data: string } };

export interface ClaudeJsonRequest<T> { system: string; content: UserBlock[]; schema: z.ZodType<T>; effort: Effort; maxTokens?: number }
export type ClaudeJsonFn = <T>(req: ClaudeJsonRequest<T>) => Promise<T>;

export interface ClaudeClientLike {
  beta: { messages: { create(params: Record<string, unknown>): Promise<{ stop_reason: string | null; content: Array<{ type: string; text?: string }> }> } };
}

export class ClaudeError extends Error {
  constructor(public reason: "api" | "refusal" | "max_tokens" | "invalid_json" | "schema", message: string) {
    super(message);
  }
}

function toOutputSchema(schema: z.ZodType<unknown>): Record<string, unknown> {
  const { $schema: _ignored, ...rest } = z.toJSONSchema(schema) as Record<string, unknown>;
  return rest;
}

export function makeClaudeJson(apiKey: string, client?: ClaudeClientLike): ClaudeJsonFn {
  const api = client ?? (new Anthropic({ apiKey }) as unknown as ClaudeClientLike);
  return async <T>(req: ClaudeJsonRequest<T>): Promise<T> => {
    let response: Awaited<ReturnType<ClaudeClientLike["beta"]["messages"]["create"]>>;
    try {
      response = await api.beta.messages.create({
        model: MODEL,
        max_tokens: req.maxTokens ?? 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: req.system,
        output_config: { effort: req.effort, format: { type: "json_schema", schema: toOutputSchema(req.schema) } },
        messages: [{ role: "user", content: req.content }],
      });
    } catch (err) {
      // Anthropic.APIError carries the HTTP status; network errors only have a name.
      const status = (err as { status?: unknown } | null)?.status;
      throw new ClaudeError("api", typeof status === "number" ? String(status) : err instanceof Error ? err.name : "unknown");
    }
    if (response.stop_reason === "refusal") throw new ClaudeError("refusal", "model declined");
    if (response.stop_reason === "max_tokens") throw new ClaudeError("max_tokens", "output truncated");
    const text = response.content.filter((b) => b.type === "text").map((b) => b.text ?? "").join("");
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new ClaudeError("invalid_json", text.slice(0, 200));
    }
    const parsed = req.schema.safeParse(raw);
    if (!parsed.success) throw new ClaudeError("schema", parsed.error.message);
    return parsed.data;
  };
}
