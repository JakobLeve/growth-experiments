/**
 * CIGO "eventi meteo" thresholds and day verdicts. Pure code, no AI: the model never sees raw
 * weather it could reinterpret, only the values and verdicts computed here.
 *
 * Sources (checked 23.11.2026):
 * - Rain/snow per trade: Circolare INPS 139/2016 (from Messaggio 28336/1998). Whether mm are per
 *   hour or per day is not stated; we judge the sum over working hours and show the wettest hour.
 * - Frost 0 °C or below up to 10:00 can justify a whole day: Messaggio INPS 1856/2017.
 * - Wind from 30 knots: Circolare 139/2016.
 * - Heat above 35 °C, real or perceived: Messaggio INPS 1856/2017, confirmed 2103/2026.
 */

export const GROUPS = ["finishing", "earthworks", "structural"] as const;
export type Group = (typeof GROUPS)[number];
export type Verdict = "likely" | "borderline" | "unlikely";
export type Event = "rain" | "frost" | "wind" | "heat";

/** Rain in mm over working hours: from `borderline` the day is worth a look, from `likely` it should carry. */
export const RAIN_THRESHOLDS: Record<Group, { borderline: number; likely: number }> = {
  finishing: { borderline: 0.5, likely: 1 },
  earthworks: { borderline: 0.75, likely: 1.5 },
  structural: { borderline: 2, likely: 3 },
};
/** Lowest official rain threshold, used for the chart before the trade is known. */
export const LOWEST_RAIN_THRESHOLD = 1;
export const WIND_KN = { borderline: 25, likely: 30 };
export const HEAT_C = { borderline: 33, likely: 35 };
export const FROST_C = { borderline: 1, likely: 0 };

/** Working hours assumed for the evaluation: 07:00 to 17:00 local time. */
export const WORK_START = 7;
export const WORK_END = 17;

export interface HourlySeries {
  time: string[]; // "YYYY-MM-DDTHH:mm", local time (Europe/Rome)
  precipitation: (number | null)[]; // mm in the hour ending at `time`
  temperature_2m: (number | null)[];
  apparent_temperature: (number | null)[];
  wind_speed_10m: (number | null)[]; // knots
}

export interface DayStats {
  date: string;
  rainWork: number; // mm 07:00 to 17:00
  rainMaxHour: number; // wettest single hour within working hours
  rainDay: number; // mm over 24 h
  minTempMorning: number | null; // lowest temperature 07:00 to 10:00
  maxWind: number | null; // knots, working hours
  maxTemp: number | null;
  maxApparent: number | null;
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const maxOf = (xs: number[]) => (xs.length ? Math.max(...xs) : null);
const minOf = (xs: number[]) => (xs.length ? Math.min(...xs) : null);

/**
 * Daily values from an hourly series. Full days up to and including `today` (YYYY-MM-DD) are returned;
 * today's later hours come from the forecast, so a stoppage can be claimed on the same day.
 */
export function dailyStats(h: HourlySeries, today: string): DayStats[] {
  const byDay = new Map<string, number[]>();
  h.time.forEach((t, i) => {
    const day = t.slice(0, 10);
    if (day > today) return;
    (byDay.get(day) ?? byDay.set(day, []).get(day)!).push(i);
  });
  const out: DayStats[] = [];
  for (const [date, idx] of [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (idx.length < 24) continue;
    const hour = (i: number) => Number(h.time[i].slice(11, 13));
    const num = (arr: (number | null)[], is: number[]) => is.map((i) => arr[i]).filter((v): v is number => typeof v === "number");
    // Precipitation at hh:00 is the amount of the hour before, so 08:00..17:00 covers 07:00 to 17:00.
    const rainIdx = idx.filter((i) => hour(i) > WORK_START && hour(i) <= WORK_END);
    const workIdx = idx.filter((i) => hour(i) >= WORK_START && hour(i) <= WORK_END);
    const morningIdx = idx.filter((i) => hour(i) >= WORK_START && hour(i) <= 10);
    const rainWorkVals = num(h.precipitation, rainIdx);
    out.push({
      date,
      rainWork: round1(rainWorkVals.reduce((a, b) => a + b, 0)),
      rainMaxHour: round1(maxOf(rainWorkVals) ?? 0),
      rainDay: round1(num(h.precipitation, idx).reduce((a, b) => a + b, 0)),
      minTempMorning: minOf(num(h.temperature_2m, morningIdx)),
      maxWind: maxOf(num(h.wind_speed_10m, workIdx)),
      maxTemp: maxOf(num(h.temperature_2m, workIdx)),
      maxApparent: maxOf(num(h.apparent_temperature, workIdx)),
    });
  }
  return out;
}

const rank: Record<Verdict, number> = { unlikely: 0, borderline: 1, likely: 2 };
const worse = (a: Verdict, b: Verdict): Verdict => (rank[a] >= rank[b] ? a : b);

export interface DayVerdict { verdict: Verdict; events: Event[] }

/** Verdict for one day and trade group. `events` lists every event that reaches at least `borderline`. */
export function judgeDay(d: DayStats, group: Group): DayVerdict {
  const parts: [Event, Verdict][] = [];
  const r = RAIN_THRESHOLDS[group];
  parts.push(["rain", d.rainWork >= r.likely ? "likely" : d.rainWork >= r.borderline ? "borderline" : "unlikely"]);
  if (d.minTempMorning !== null) {
    parts.push(["frost", d.minTempMorning <= FROST_C.likely ? "likely" : d.minTempMorning <= FROST_C.borderline ? "borderline" : "unlikely"]);
  }
  if (d.maxWind !== null) {
    parts.push(["wind", d.maxWind >= WIND_KN.likely ? "likely" : d.maxWind >= WIND_KN.borderline ? "borderline" : "unlikely"]);
  }
  const heat = Math.max(d.maxTemp ?? -99, d.maxApparent ?? -99);
  parts.push(["heat", heat > HEAT_C.likely ? "likely" : heat >= HEAT_C.borderline ? "borderline" : "unlikely"]);
  let verdict: Verdict = "unlikely";
  for (const [, v] of parts) verdict = worse(verdict, v);
  return { verdict, events: parts.filter(([, v]) => v !== "unlikely").map(([e]) => e) };
}

/** Days that cross the lowest rain threshold or any other event: highlighted in the chart before the trade is known. */
export function highlightDay(d: DayStats): boolean {
  return judgeDay(d, "finishing").verdict === "likely";
}

/**
 * Filing deadline for weather events: end of the month after the month in which the suspension
 * began (D.Lgs. 148/2015 art. 15 c. 2). Returns YYYY-MM-DD.
 */
export function filingDeadline(date: string): string {
  const [y, m] = date.split("-").map(Number);
  // Day 0 of the month after next = last day of the following month.
  const last = new Date(Date.UTC(y, m + 1, 0));
  return last.toISOString().slice(0, 10);
}
