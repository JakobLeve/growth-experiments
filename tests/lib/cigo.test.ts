import { describe, expect, it } from "vitest";
import { dailyStats, filingDeadline, judgeDay, highlightDay, type DayStats, type HourlySeries } from "../../src/lib/cigo";

function series(days: string[], fill: (day: string, hour: number) => Partial<{ p: number; t: number; a: number; w: number }>): HourlySeries {
  const h: HourlySeries = { time: [], precipitation: [], temperature_2m: [], apparent_temperature: [], wind_speed_10m: [] };
  for (const day of days) {
    for (let hour = 0; hour < 24; hour++) {
      const v = { p: 0, t: 10, a: 10, w: 5, ...fill(day, hour) };
      h.time.push(`${day}T${String(hour).padStart(2, "0")}:00`);
      h.precipitation.push(v.p);
      h.temperature_2m.push(v.t);
      h.apparent_temperature.push(v.a);
      h.wind_speed_10m.push(v.w);
    }
  }
  return h;
}

const base: DayStats = { date: "2026-11-10", rainWork: 0, rainMaxHour: 0, rainDay: 0, minTempMorning: 8, maxWind: 5, maxTemp: 12, maxApparent: 11 };

describe("dailyStats", () => {
  it("sums rain only over working hours, counting the hour before each timestamp", () => {
    const h = series(["2026-11-10"], (_d, hour) => ({ p: hour === 8 || hour === 17 ? 1 : hour === 3 || hour === 18 ? 5 : 0 }));
    const [d] = dailyStats(h, "2026-11-23");
    expect(d.rainWork).toBe(2);
    expect(d.rainDay).toBe(12);
    expect(d.rainMaxHour).toBe(1);
  });

  it("takes the morning low between 07:00 and 10:00 only", () => {
    const h = series(["2026-11-10"], (_d, hour) => ({ t: hour === 5 ? -4 : hour === 9 ? -0.5 : hour === 12 ? -2 : 3 }));
    expect(dailyStats(h, "2026-11-23")[0].minTempMorning).toBe(-0.5);
  });

  it("keeps today, drops future and incomplete days", () => {
    const h = series(["2026-11-21", "2026-11-22", "2026-11-23", "2026-11-24"], () => ({}));
    expect(dailyStats(h, "2026-11-23").map((d) => d.date)).toEqual(["2026-11-21", "2026-11-22", "2026-11-23"]);
    h.time.pop();
    expect(dailyStats(h, "2026-11-24").map((d) => d.date)).toEqual(["2026-11-21", "2026-11-22", "2026-11-23"]);
  });
});

describe("judgeDay", () => {
  it("applies the per-trade rain thresholds of Circolare 139/2016", () => {
    const wet = { ...base, rainWork: 1.2 };
    expect(judgeDay(wet, "finishing").verdict).toBe("likely");
    expect(judgeDay(wet, "earthworks").verdict).toBe("borderline");
    expect(judgeDay(wet, "structural").verdict).toBe("unlikely");
    expect(judgeDay({ ...base, rainWork: 2.4 }, "structural").verdict).toBe("borderline");
    expect(judgeDay({ ...base, rainWork: 3 }, "structural").verdict).toBe("likely");
  });

  it("counts frost up to 10:00, wind from 30 knots and heat above 35 °C", () => {
    expect(judgeDay({ ...base, minTempMorning: 0 }, "structural")).toEqual({ verdict: "likely", events: ["frost"] });
    expect(judgeDay({ ...base, maxWind: 31 }, "structural")).toEqual({ verdict: "likely", events: ["wind"] });
    expect(judgeDay({ ...base, maxTemp: 33, maxApparent: 36 }, "structural")).toEqual({ verdict: "likely", events: ["heat"] });
    expect(judgeDay({ ...base, maxTemp: 35 }, "structural").verdict).toBe("borderline");
    expect(judgeDay(base, "finishing")).toEqual({ verdict: "unlikely", events: [] });
  });

  it("highlights days over the lowest threshold before the trade is known", () => {
    expect(highlightDay({ ...base, rainWork: 1 })).toBe(true);
    expect(highlightDay({ ...base, rainWork: 0.6 })).toBe(false);
  });
});

describe("filingDeadline", () => {
  it("is the last day of the following month", () => {
    expect(filingDeadline("2026-11-20")).toBe("2026-12-31");
    expect(filingDeadline("2026-12-03")).toBe("2027-01-31");
    expect(filingDeadline("2027-01-15")).toBe("2027-02-28");
  });
});
