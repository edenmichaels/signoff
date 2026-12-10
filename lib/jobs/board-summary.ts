import { dueFlag } from "./due";
import type { JobStatus } from "./status";

export type TodayJob = { status: JobStatus; dueDate: string | null; proofSent: boolean };

export type TodayCounts = { dueToday: number; overdue: number; waitingOnCustomer: number };

/**
 * Waiting for the customer to answer: a quote is out (Quoted), or a proof has been sent and not answered (Proofing).
 * Proofing jobs still being drawn are waiting on the shop, not the customer.
 */
export function isWaitingOnCustomer(job: { status: JobStatus; proofSent: boolean }): boolean {
  return job.status === "quoted" || (job.status === "proofing" && job.proofSent);
}

/** Counts for the "today" line above the board. Done or cancelled jobs are never due or overdue. */
export function todayCounts(jobs: readonly TodayJob[], today: string): TodayCounts {
  const counts: TodayCounts = { dueToday: 0, overdue: 0, waitingOnCustomer: 0 };
  for (const j of jobs) {
    const flag = dueFlag(j.dueDate, j.status, today);
    if (flag === "overdue") counts.overdue++;
    else if (flag && j.dueDate === today) counts.dueToday++;
    if (isWaitingOnCustomer(j)) counts.waitingOnCustomer++;
  }
  return counts;
}

/** "3 due today · 2 overdue · 4 waiting on customers". Parts that are 0 are left out. */
export function todayLine(c: TodayCounts): string {
  const parts = [
    c.dueToday ? `${c.dueToday} due today` : "",
    c.overdue ? `${c.overdue} overdue` : "",
    c.waitingOnCustomer ? `${c.waitingOnCustomer} waiting on ${c.waitingOnCustomer === 1 ? "a customer" : "customers"}` : "",
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Nothing due or overdue today";
}

export type ColumnTotal = { totalMinor: number; priced: number; complete: boolean };

/**
 * Sum of the quote totals in one column. Jobs without a quote (or that the viewer can't price) are skipped.
 * `complete` is false when any quote counted couldn't be fully priced, same as the card's "(not all priced)".
 */
export function columnTotal(jobs: readonly { quoteTotalMinor: number | null; quoteComplete: boolean }[]): ColumnTotal {
  const out: ColumnTotal = { totalMinor: 0, priced: 0, complete: true };
  for (const j of jobs) {
    if (j.quoteTotalMinor === null) continue;
    out.totalMinor += j.quoteTotalMinor;
    out.priced++;
    if (!j.quoteComplete) out.complete = false;
  }
  return out;
}
