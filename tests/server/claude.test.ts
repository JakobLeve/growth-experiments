import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { makeClaudeJson, ClaudeError, MODEL } from "../../src/server/claude";

const schema = z.strictObject({ subject: z.string(), letter: z.string() });

function fakeClient(response: unknown) {
  const create = vi.fn(async (_params: Record<string, unknown>) => response as { stop_reason: string | null; content: Array<{ type: string; text?: string }> });
  return { client: { beta: { messages: { create } } }, create };
}

describe("makeClaudeJson", () => {
  it("sends model, fallbacks, effort and json schema, and parses the answer", async () => {
    const { client, create } = fakeClient({ stop_reason: "end_turn", content: [{ type: "text", text: '{"subject":"S","letter":"L"}' }] });
    const call = makeClaudeJson("key", client);
    const out = await call({ system: "sys", content: [{ type: "text", text: "hi" }], schema, effort: "low" });
    expect(out).toEqual({ subject: "S", letter: "L" });
    const params = create.mock.calls[0][0] as Record<string, any>;
    expect(params.model).toBe(MODEL);
    expect(params.betas).toEqual(["server-side-fallback-2026-07-01"]);
    expect(params.fallbacks).toBe("default");
    expect(params.output_config.effort).toBe("low");
    expect(params.output_config.format.type).toBe("json_schema");
    expect(params.output_config.format.schema.$schema).toBeUndefined();
    expect(params.thinking).toBeUndefined();
  });

  it("throws on refusal", async () => {
    const { client } = fakeClient({ stop_reason: "refusal", content: [] });
    await expect(makeClaudeJson("k", client)({ system: "", content: [], schema, effort: "low" })).rejects.toMatchObject({ reason: "refusal" });
  });

  it("throws on invalid json and on schema mismatch", async () => {
    const bad = fakeClient({ stop_reason: "end_turn", content: [{ type: "text", text: "not json" }] });
    await expect(makeClaudeJson("k", bad.client)({ system: "", content: [], schema, effort: "low" })).rejects.toBeInstanceOf(ClaudeError);
    const wrong = fakeClient({ stop_reason: "end_turn", content: [{ type: "text", text: '{"subject":1}' }] });
    await expect(makeClaudeJson("k", wrong.client)({ system: "", content: [], schema, effort: "low" })).rejects.toMatchObject({ reason: "schema" });
  });

  it("wraps errors thrown by the SDK call as ClaudeError api with the status", async () => {
    const create = vi.fn(async () => {
      throw Object.assign(new Error("Overloaded"), { status: 529 });
    });
    const call = makeClaudeJson("k", { beta: { messages: { create } } });
    const err = await call({ system: "", content: [], schema, effort: "low" }).catch((e) => e);
    expect(err).toBeInstanceOf(ClaudeError);
    expect(err.reason).toBe("api");
    expect(err.message).toBe("529");
  });

  it("uses the error name when there is no status, for example a network error", async () => {
    const create = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    const err = await makeClaudeJson("k", { beta: { messages: { create } } })({ system: "", content: [], schema, effort: "low" }).catch((e) => e);
    expect(err).toMatchObject({ reason: "api", message: "TypeError" });
  });
});
