import type { JobStatus } from "./status";

/** Columns where work is about to start or under way, so a missing deposit matters. */
const NEEDS_DEPOSIT: readonly JobStatus[] = ["approved", "in_production"];

/**
 * True when the job should show "Waiting for deposit": it's Approved or In production, the shop asks for a deposit,
 * the quote has a total, and no deposit has been recorded. `quoteTotalMinor` is null when there's no quote
 * (or the viewer can't see prices), which never shows the badge.
 */
export function isWaitingForDeposit(job: {
  status: JobStatus;
  quoteTotalMinor: number | null;
  depositPercent: number;
  depositPaidAt: string | null;
}): boolean {
  return (
    NEEDS_DEPOSIT.includes(job.status) &&
    job.depositPercent > 0 &&
    (job.quoteTotalMinor ?? 0) > 0 &&
    !job.depositPaidAt
  );
}
