import { z } from "zod";
import { SIZE_BUCKETS } from "../../lib/sizeBucket";

export const QuoteInput = z.object({
  lang: z.enum(["it", "es", "en", "de"]),
  country: z.enum(["IT", "ES"]),
  trade: z.string().trim().max(60).optional(),
  tone: z.enum(["nice", "honest", "oldmaster"]),
  images: z.array(z.string().min(100).max(2_000_000)).min(1).max(3),
  turnstileToken: z.string(),
});
export type QuoteInputT = z.infer<typeof QuoteInput>;

export const QuoteOutput = z.strictObject({
  isQuote: z.boolean(),
  numbers: z.strictObject({
    positions: z.array(
      z.strictObject({
        description: z.string(),
        quantity: z.number().nullable(),
        unit: z.string().nullable(),
        unitPrice: z.number().nullable(),
        lineTotal: z.number().nullable(),
      }),
    ),
    subtotal: z.number().nullable(),
    vatRate: z.number().nullable(),
    vatAmount: z.number().nullable(),
    total: z.number().nullable(),
  }),
  score: z.number(),
  findings: z.array(
    z.strictObject({
      checkId: z.string(),
      severity: z.enum(["high", "medium", "low"]),
      title: z.string(),
      explanation: z.string(),
    }),
  ),
  trade: z.string().nullable(),
  sizeBucket: z.enum(SIZE_BUCKETS),
});
export type QuoteOutputT = z.infer<typeof QuoteOutput>;
