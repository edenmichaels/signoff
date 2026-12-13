/** Sign or car/vehicle jobs, and how much of a vehicle gets wrapped. Plain values, so browser code can use them without the form checks. */
export const JOB_TYPES = ["sign", "vehicle"] as const;
export type JobType = (typeof JOB_TYPES)[number];
export const JOB_TYPE_LABELS: Record<JobType, string> = { sign: "Sign", vehicle: "Car / vehicle" };

export const WRAP_COVERAGES = ["full", "half", "decals"] as const;
export type WrapCoverage = (typeof WRAP_COVERAGES)[number];
export const WRAP_COVERAGE_LABELS: Record<WrapCoverage, string> = {
  full: "Full wrap",
  half: "Half wrap",
  decals: "Decals only",
};
export const isWrapCoverage = (v: string | null): v is WrapCoverage => (WRAP_COVERAGES as readonly (string | null)[]).includes(v);
