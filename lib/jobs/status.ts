/** Board columns, in order. Keep in sync with the job_status enum in the database. */
export const JOB_STATUSES = [
  "enquiry",
  "quoted",
  "proofing",
  "approved",
  "in_production",
  "installed",
  "invoiced",
  "cancelled",
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  enquiry: "Enquiry",
  quoted: "Quoted",
  proofing: "Proofing",
  approved: "Approved",
  in_production: "In production",
  installed: "Installed",
  invoiced: "Invoiced",
  cancelled: "Cancelled",
};

/**
 * Where a job may move from each column. The database has the same table
 * (see job_status_move_allowed in the migrations) so the rule holds even outside the app.
 */
const MOVES: Record<JobStatus, readonly JobStatus[]> = {
  enquiry: ["quoted", "proofing", "cancelled"],
  quoted: ["enquiry", "proofing", "cancelled"],
  proofing: ["quoted", "approved", "cancelled"],
  approved: ["proofing", "in_production", "cancelled"],
  in_production: ["approved", "installed", "cancelled"],
  installed: ["in_production", "invoiced", "cancelled"],
  invoiced: ["installed"],
  cancelled: ["enquiry"],
};

export function allowedNextStatuses(from: JobStatus): JobStatus[] {
  return [...MOVES[from]];
}

export type MoveResult = { ok: true } | { ok: false; reason: string };

export function canMoveJob(
  from: JobStatus,
  to: JobStatus,
  opts: { hasApprovedProof?: boolean } = {},
): MoveResult {
  if (from === to) return { ok: false, reason: "The job is already there." };
  if (!MOVES[from].includes(to)) {
    return {
      ok: false,
      reason: `A job can't move from ${JOB_STATUS_LABELS[from]} to ${JOB_STATUS_LABELS[to]}.`,
    };
  }
  if (to === "approved" && from === "proofing" && !opts.hasApprovedProof) {
    return { ok: false, reason: "A job needs an approved proof before it can move to Approved." };
  }
  return { ok: true };
}

export function isJobStatus(value: unknown): value is JobStatus {
  return typeof value === "string" && (JOB_STATUSES as readonly string[]).includes(value);
}
