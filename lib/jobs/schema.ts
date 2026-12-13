import { z } from "zod";
import { optionalText, optionalUuid, requiredText } from "@/lib/forms";

const isRealDate = (v: string) => {
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

export const JOB_TYPES = ["sign", "vehicle"] as const;
export type JobType = (typeof JOB_TYPES)[number];
export const JOB_TYPE_LABELS: Record<JobType, string> = { sign: "Sign", vehicle: "Car / vehicle" };

export const WRAP_COVERAGES = ["full", "half", "decals"] as const;
export const WRAP_COVERAGE_LABELS: Record<(typeof WRAP_COVERAGES)[number], string> = {
  full: "Full wrap",
  half: "Half wrap",
  decals: "Decals only",
};

export const jobSchema = z.object({
  /** Sign or car/vehicle: decides which proof the job gets. Blank means a sign, like every job made before this. */
  job_type: z.enum(JOB_TYPES, { error: "Choose Sign or Car / vehicle." }).optional().default("sign"),
  vehicle_make_model: optionalText(200),
  vehicle_colour: optionalText(100),
  vehicle_rego: optionalText(20),
  wrap_coverage: z
    .enum(WRAP_COVERAGES, { error: "Choose full wrap, half wrap or decals only." })
    .or(z.literal(""))
    .optional()
    .transform((v) => (v ? v : null)),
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
}).transform((job) =>
  // Vehicle details only belong on car jobs, so a sign job never keeps stale ones.
  job.job_type === "vehicle" ? job : { ...job, vehicle_make_model: null, vehicle_colour: null, vehicle_rego: null, wrap_coverage: null },
);
export type JobInput = z.infer<typeof jobSchema>;
