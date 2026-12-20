import { dailyStats, highlightDay, judgeDay, type DayStats, type DayVerdict } from "../../lib/cigo";
import { RESULT_TEXT_MAX } from "../../lib/resultText";
import { ClaudeError } from "../claude";
import type { Deps } from "../deps";
import { fail, ok, type HandlerResult } from "../http";
import { buildCigoPrompt } from "./prompt";
import { CigoInput, CigoOutput, type CigoOutputT } from "./schema";
import { Place, romeToday, WeatherError, type WeatherClient } from "./weather";

export interface CigoDay extends DayStats, DayVerdict {}

export async function handlePlaces(q: string | null, lang: string | null, ip: string, deps: Deps, wx: WeatherClient): Promise<HandlerResult> {
  const query = (q ?? "").trim();
  if (query.length < 2 || query.length > 60) return ok({ places: [] });
  if (!(await deps.rateLimit("weather", ip))) return fail(429, "limit");
  try {
    return ok({ places: await wx.searchPlaces(query, lang === "en" ? "en" : "it") });
  } catch (err) {
    if (err instanceof WeatherError) return fail(502, "weather");
    throw err;
  }
}

export async function handleWeather(lat: string | null, lon: string | null, ip: string, deps: Deps, wx: WeatherClient): Promise<HandlerResult> {
  const p = Place.pick({ latitude: true, longitude: true }).safeParse({ latitude: Number(lat), longitude: Number(lon) });
  if (!p.success) return fail(400, "invalid");
  if (!(await deps.rateLimit("weather", ip))) return fail(429, "limit");
  try {
    const today = romeToday(deps.now());
    const days = dailyStats(await wx.hourly(p.data.latitude, p.data.longitude), today).slice(-30);
    return ok({ days: days.map((d) => ({ ...d, highlight: highlightDay(d), today: d.date === today })) });
  } catch (err) {
    if (err instanceof WeatherError) return fail(502, "weather");
    throw err;
  }
}

export async function handleCigo(body: unknown, ip: string, deps: Deps, wx: WeatherClient): Promise<HandlerResult> {
  const parsed = CigoInput.safeParse(body);
  if (!parsed.success) return fail(400, "invalid");
  const input = parsed.data;
  if (!(await deps.verifyTurnstile(input.turnstileToken, ip))) return fail(403, "bot");
  if (!(await deps.rateLimit("ai", ip))) return fail(429, "limit");

  // Weather is fetched again on the server: the client only names the days, never the values.
  let all: DayStats[];
  try {
    all = dailyStats(await wx.hourly(input.place.latitude, input.place.longitude), romeToday(deps.now())).slice(-30);
  } catch (err) {
    if (err instanceof WeatherError) return fail(502, "weather");
    throw err;
  }
  const wanted = new Set(input.days);
  const days = all.filter((d) => wanted.has(d.date));
  if (days.length !== wanted.size) return fail(400, "invalid");

  const prompt = buildCigoPrompt(input, days);
  let out: CigoOutputT;
  try {
    out = await deps.claudeJson({ system: prompt.system, content: [{ type: "text", text: prompt.text }], schema: CigoOutput, effort: "low" });
  } catch (err) {
    if (err instanceof ClaudeError) return fail(502, "ai");
    throw err;
  }
  const judged: CigoDay[] = days.map((d) => ({ ...d, ...judgeDay(d, out.group) }));
  const resultText = out.isWork ? out.report.slice(0, RESULT_TEXT_MAX) : "";
  return ok({
    isWork: out.isWork, group: out.group, trade: out.trade, phase: out.phase,
    workers: out.workers !== null && out.workers > 0 ? Math.round(out.workers) : null, summary: out.summary,
    days: judged, report: resultText, resultText, resultSig: await deps.sign(resultText),
  });
}
