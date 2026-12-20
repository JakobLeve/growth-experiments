import { z } from "zod";
import { GROUPS } from "../../lib/cigo";
import { Place } from "./weather";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const CigoInput = z.object({
  lang: z.enum(["it", "en", "de"]),
  place: Place,
  days: z.array(isoDate).min(1).max(15),
  work: z.string().trim().min(3).max(300),
  turnstileToken: z.string(),
});
export type CigoInputT = z.infer<typeof CigoInput>;

export const CigoOutput = z.strictObject({
  isWork: z.boolean(),
  group: z.enum(GROUPS),
  trade: z.string(),
  phase: z.string(),
  // Plain number: structured outputs may reject integer bounds; the handler rounds.
  workers: z.number().nullable(),
  report: z.string(),
  summary: z.string(),
});
export type CigoOutputT = z.infer<typeof CigoOutput>;
