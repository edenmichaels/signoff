import { z } from "zod";
import { optionalText, optionalUuid, requiredText } from "@/lib/forms";

const isRealDate = (v: string) => {
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

export const jobSchema = z.object({
  title: requiredText("Job title", 200),
  customer_id: z.uuid({ error: "Choose a customer." }),
  site_id: optionalUuid,
  due_date: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || isRealDate(v), { error: "Enter a real date." }),
  assigned_to: optionalUuid,
  notes: optionalText(),
  /** Used to warn about indoor-only materials and missing laminate. */
  is_outdoor: z
    .enum(["outdoor", "indoor"])
    .optional()
    .transform((v) => v !== "indoor"),
  /** Curves and vehicles need cast vinyl. */
  is_curved: z
    .enum(["yes", "no"])
    .optional()
    .transform((v) => v === "yes"),
});
export type JobInput = z.infer<typeof jobSchema>;
