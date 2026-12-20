import { z } from "zod";

export const VerifactuInput = z.object({
  lang: z.enum(["es", "en", "de"]),
  entity: z.enum(["company", "selfEmployed"]),
  territory: z.enum(["common", "basque", "navarra"]),
  method: z.enum(["hand", "office", "software"]),
  softwareName: z.string().trim().max(60).optional(),
  volume: z.enum(["few", "many"]),
  image: z.string().min(100).max(2_000_000).optional(),
  turnstileToken: z.string(),
});
export type VerifactuInputT = z.infer<typeof VerifactuInput>;

export const VerifactuOutput = z.strictObject({
  isInvoice: z.boolean().nullable(),
  missingFields: z.array(z.strictObject({ field: z.string(), explanation: z.string() })),
  plan: z.array(z.string()),
  summary: z.string(),
});
export type VerifactuOutputT = z.infer<typeof VerifactuOutput>;
