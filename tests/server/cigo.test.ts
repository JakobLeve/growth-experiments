import { describe, expect, it, vi } from "vitest";
import { handleCigo, handlePlaces, handleWeather } from "../../src/server/cigo/handler";
import { buildCigoPrompt } from "../../src/server/cigo/prompt";
import { makeWeatherClient, romeToday, WeatherError, type WeatherClient } from "../../src/server/cigo/weather";
import { ClaudeError } from "../../src/server/claude";
import { hmacHex } from "../../src/server/sign";
import type { Deps } from "../../src/server/deps";
import type { HourlySeries } from "../../src/lib/cigo";

function hourly(days: string[], wetDay: string): HourlySeries {
  const h: HourlySeries = { time: [], precipitation: [], temperature_2m: [], apparent_temperature: [], wind_speed_10m: [] };
  for (const d of days) for (let i = 0; i < 24; i++) {
    h.time.push(`${d}T${String(i).padStart(2, "0")}:00`);
    h.precipitation.push(d === wetDay && i >= 9 && i <= 12 ? 0.5 : 0);
    h.temperature_2m.push(8); h.apparent_temperature.push(6); h.wind_speed_10m.push(4);
  }
  return h;
}

const place = { name: "Bergamo", province: "Bergamo", region: "Lombardia", latitude: 45.69, longitude: 9.67, elevation: 249 };
const body = { lang: "it", place, days: ["2026-11-20", "2026-11-21"], work: "stavamo intonacando la facciata al secondo piano, 4 operai", turnstileToken: "tok" };
const aiOut = { isWork: true, group: "finishing", trade: "intonacatore", phase: "intonaco esterno", workers: 4, report: "RELAZIONE TECNICA - CIGO EVENTI METEO\n...", summary: "Il 20/11 è forte." };

function wx(overrides: Partial<WeatherClient> = {}): WeatherClient {
  return {
    searchPlaces: vi.fn(async () => [place]),
    hourly: vi.fn(async () => hourly(["2026-11-19", "2026-11-20", "2026-11-21", "2026-11-22", "2026-11-23"], "2026-11-20")),
    ...overrides,
  };
}

function deps(overrides: Partial<Deps> = {}): Deps {
  return {
    claudeJson: vi.fn(async () => aiOut) as unknown as Deps["claudeJson"],
    verifyTurnstile: vi.fn(async () => true),
    rateLimit: vi.fn(async () => true),
    now: () => new Date("2026-11-23T09:00:00Z"),
    postToN8n: vi.fn(async () => true),
    capture: vi.fn(async () => undefined),
    sign: (text: string) => hmacHex("test-secret", text),
    ...overrides,
  };
}

describe("handleCigo", () => {
  it("judges the chosen days in code and signs the report", async () => {
    const r = await handleCigo(body, "ip", deps(), wx());
    expect(r.status).toBe(200);
    const b = r.body as any;
    expect(b.days.map((d: any) => [d.date, d.verdict])).toEqual([["2026-11-20", "likely"], ["2026-11-21", "unlikely"]]);
    expect(b.days[0].rainWork).toBe(2);
    expect(b.resultSig).toBe(await hmacHex("test-secret", b.resultText));
  });

  it("refuses days outside the fetched weather, so no values can be smuggled in", async () => {
    expect((await handleCigo({ ...body, days: ["2026-10-01"] }, "ip", deps(), wx())).status).toBe(400);
    expect((await handleCigo({ ...body, days: ["2026-11-24"] }, "ip", deps(), wx())).status).toBe(400);
    // Today (Rome time) can be claimed: its later hours come from the forecast.
    expect((await handleCigo({ ...body, days: ["2026-11-23"] }, "ip", deps(), wx())).status).toBe(200);
  });

  it("returns no report text when the sentence is not construction work", async () => {
    const d = deps({ claudeJson: vi.fn(async () => ({ ...aiOut, isWork: false, report: "x" })) as unknown as Deps["claudeJson"] });
    const b = (await handleCigo(body, "ip", d, wx())).body as any;
    expect(b.resultText).toBe("");
  });

  it("maps bot, limit, weather and AI failures", async () => {
    expect((await handleCigo(body, "ip", deps({ verifyTurnstile: async () => false }), wx())).status).toBe(403);
    expect((await handleCigo(body, "ip", deps({ rateLimit: async () => false }), wx())).status).toBe(429);
    expect((await handleCigo(body, "ip", deps(), wx({ hourly: async () => { throw new WeatherError("down"); } }))).status).toBe(502);
    const ai = deps({ claudeJson: (async () => { throw new ClaudeError("refusal", "x"); }) as unknown as Deps["claudeJson"] });
    expect((await handleCigo(body, "ip", ai, wx())).body).toEqual({ error: "ai" });
    expect((await handleCigo({ ...body, lang: "es" }, "ip", deps(), wx())).status).toBe(400);
  });
});

describe("handlePlaces and handleWeather", () => {
  it("searches from two characters on and limits by IP", async () => {
    expect((await handlePlaces("B", "it", "ip", deps(), wx())).body).toEqual({ places: [] });
    expect((await handlePlaces("Berg", "it", "ip", deps(), wx())).body).toEqual({ places: [place] });
    expect((await handlePlaces("Berg", "it", "ip", deps({ rateLimit: async () => false }), wx())).status).toBe(429);
  });

  it("returns complete days up to today with highlight and today flags", async () => {
    const b = (await handleWeather("45.69", "9.67", "ip", deps(), wx())).body as any;
    expect(b.days.map((d: any) => d.date)).toEqual(["2026-11-19", "2026-11-20", "2026-11-21", "2026-11-22", "2026-11-23"]);
    expect(b.days[1].highlight).toBe(true);
    expect(b.days.map((d: any) => d.today)).toEqual([false, false, false, false, true]);
    expect((await handleWeather("x", "9", "ip", deps(), wx())).status).toBe(400);
    expect((await handleWeather("52.5", "13.4", "ip", deps(), wx())).status).toBe(400);
  });
});

describe("weather client", () => {
  it("keeps only Italian places and shortens the province name", async () => {
    const fetchFn = vi.fn(async () => new Response(JSON.stringify({ results: [
      { name: "Bergamo", latitude: 45.69, longitude: 9.67, elevation: 249, admin1: "Lombardia", admin2: "Provincia di Bergamo", country_code: "IT" },
      { name: "Bergamo", latitude: 1, longitude: 1, country_code: "US" },
    ] }))) as unknown as typeof fetch;
    expect(await makeWeatherClient(fetchFn).searchPlaces("Berg", "it")).toEqual([place]);
  });

  it("uses Rome's date as the day boundary", () => {
    expect(romeToday(new Date("2026-11-22T23:30:00Z"))).toBe("2026-11-23");
  });
});

describe("buildCigoPrompt", () => {
  it("passes only computed values and keeps placeholders for company data", () => {
    const p = buildCigoPrompt(body as any, [{ date: "2026-11-20", rainWork: 2, rainMaxHour: 0.5, rainDay: 2, minTempMorning: 8, maxWind: 4, maxTemp: 8, maxApparent: 6 }]);
    expect(p.text).toContain('"rain_mm_working_hours": 2');
    expect(p.text).toContain('"verdict": "likely"');
    expect(p.system).toContain("[RAGIONE SOCIALE]");
    expect(p.system).toContain("D.P.R. 445/2000");
  });
});
