import { z } from "zod";

// A real calendar day: "2026-02-30" parses in some engines but does not round-trip.
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((s) => {
    const ms = Date.parse(s + "T00:00:00Z");
    return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === s;
  });

export const ReminderInput = z.object({
  lang: z.enum(["it", "es", "en", "de"]),
  country: z.enum(["IT", "ES"]),
  customerType: z.enum(["business", "private"]),
  amount: z.number().positive().max(10_000_000),
  invoiceNumber: z.string().trim().min(1).max(50),
  invoiceDate: isoDate,
  dueDate: isoDate,
  workDescription: z.string().trim().min(3).max(300),
  customerName: z.string().trim().max(100).optional(),
  stage: z.enum(["reminder", "dunning", "final"]),
  turnstileToken: z.string(),
});
export type ReminderInputT = z.infer<typeof ReminderInput>;

export const ReminderOutput = z.strictObject({
  subject: z.string(),
  letter: z.string(),
  whatsapp: z.string(),
  explanation: z.string(),
});
export type ReminderOutputT = z.infer<typeof ReminderOutput>;
