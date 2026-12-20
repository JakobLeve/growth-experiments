import { afterEach, describe, expect, it, vi } from "vitest";
import { logError } from "../../src/server/http";

afterEach(() => vi.restoreAllMocks());

describe("logError", () => {
  it("logs route, error name and message as one JSON line", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    logError("unlock", new RangeError("boom"));
    expect(JSON.parse(String(log.mock.calls[0][0]))).toEqual({ route: "unlock", name: "RangeError", message: "boom" });
  });

  it("handles thrown values that are not errors", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    logError("trial", "text");
    expect(JSON.parse(String(log.mock.calls[0][0]))).toEqual({ route: "trial", name: "unknown", message: "text" });
  });
});
