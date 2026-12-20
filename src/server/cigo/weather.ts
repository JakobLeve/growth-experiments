import { z } from "zod";
import type { HourlySeries } from "../../lib/cigo";

/** Weather source: Open-Meteo (model data, free for non-commercial use only, see spec section 6). */
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WX_URL = "https://api.open-meteo.com/v1/forecast";

export const Place = z.object({
  name: z.string().trim().min(1).max(100),
  province: z.string().trim().max(100).nullable(),
  region: z.string().trim().max(100).nullable(),
  latitude: z.number().min(35).max(48),
  longitude: z.number().min(6).max(19),
  elevation: z.number().nullable(),
});
export type PlaceT = z.infer<typeof Place>;

export interface WeatherClient {
  searchPlaces(q: string, lang: "it" | "en"): Promise<PlaceT[]>;
  hourly(lat: number, lon: number): Promise<HourlySeries>;
}

export class WeatherError extends Error {}

const GeoResponse = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        elevation: z.number().optional(),
        admin1: z.string().optional(),
        admin2: z.string().optional(),
        country_code: z.string(),
      }),
    )
    .optional(),
});

const nums = z.array(z.number().nullable());
const WxResponse = z.object({
  hourly: z.object({ time: z.array(z.string()), precipitation: nums, temperature_2m: nums, apparent_temperature: nums, wind_speed_10m: nums }),
});

export function makeWeatherClient(fetchFn: typeof fetch = fetch): WeatherClient {
  async function getJson(url: URL): Promise<unknown> {
    const res = await fetchFn(url.toString(), { headers: { accept: "application/json" } });
    if (!res.ok) throw new WeatherError(`status ${res.status}`);
    return res.json();
  }
  return {
    async searchPlaces(q, lang) {
      const url = new URL(GEO_URL);
      url.searchParams.set("name", q);
      url.searchParams.set("count", "8");
      url.searchParams.set("language", lang);
      url.searchParams.set("countryCode", "IT");
      const parsed = GeoResponse.safeParse(await getJson(url));
      if (!parsed.success) throw new WeatherError("geo schema");
      return (parsed.data.results ?? [])
        .filter((r) => r.country_code === "IT")
        .map((r) => ({
          name: r.name,
          province: r.admin2?.replace(/^(Provincia|Città metropolitana|Libero consorzio comunale) di /i, "") ?? null,
          region: r.admin1 ?? null,
          latitude: r.latitude,
          longitude: r.longitude,
          elevation: r.elevation ?? null,
        }));
    },
    async hourly(lat, lon) {
      const url = new URL(WX_URL);
      url.searchParams.set("latitude", String(lat));
      url.searchParams.set("longitude", String(lon));
      url.searchParams.set("hourly", "precipitation,temperature_2m,apparent_temperature,wind_speed_10m");
      url.searchParams.set("past_days", "31");
      url.searchParams.set("forecast_days", "1");
      url.searchParams.set("timezone", "Europe/Rome");
      url.searchParams.set("wind_speed_unit", "kn");
      const parsed = WxResponse.safeParse(await getJson(url));
      if (!parsed.success) throw new WeatherError("weather schema");
      return parsed.data.hourly;
    },
  };
}

/** Today's date in Rome, YYYY-MM-DD: the day boundary of the weather series. */
export function romeToday(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
