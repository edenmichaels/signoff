import { JOB_STATUS_LABELS, type JobStatus } from "./status";

/** The 7 steps every job goes through, in order (every status except Cancelled). */
export const JOB_STEPS = ["enquiry", "quoted", "proofing", "approved", "in_production", "installed", "invoiced"] as const satisfies readonly JobStatus[];

export type JobStep = (typeof JOB_STEPS)[number];

/** Done = ticked off, current = where the job is now, todo = still to come. */
export type StepState = "done" | "current" | "todo";

export type JobProgress =
  | { cancelled: true }
  | {
      cancelled: false;
      /** 1-based position of the current step. */
      current: number;
      total: number;
      steps: { status: JobStep; label: string; state: StepState }[];
    };

/** Where a job is up to on the step bar. A cancelled job has no step. */
export function jobProgress(status: JobStatus): JobProgress {
  const index = JOB_STEPS.indexOf(status as JobStep);
  if (index < 0) return { cancelled: true };
  return {
    cancelled: false,
    current: index + 1,
    total: JOB_STEPS.length,
    steps: JOB_STEPS.map((s, i) => ({
      status: s,
      label: JOB_STATUS_LABELS[s],
      state: i < index ? "done" : i === index ? "current" : "todo",
    })),
  };
}

/** One line for small screens, e.g. "Step 4 of 7: Approved", or "Cancelled". */
export function progressSummary(status: JobStatus): string {
  const p = jobProgress(status);
  return p.cancelled ? JOB_STATUS_LABELS.cancelled : `Step ${p.current} of ${p.total}: ${JOB_STATUS_LABELS[status]}`;
}
