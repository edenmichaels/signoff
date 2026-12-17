import { dueFlag, todayInBrisbane } from "@/lib/jobs/due";
import type { JobStatus } from "@/lib/jobs/status";

/** Jobs that are finished or off: they don't count as work in progress or upcoming installs. */
const DONE: readonly JobStatus[] = ["installed", "invoiced", "cancelled"];

export type DashboardJob = { id: string; status: JobStatus; dueDate: string | null; installDate?: string | null };
export type DashboardQuote = { totalMinor: number; complete: boolean };
/** One customer approval of a proof (approval_events with action "approved"). */
export type DashboardApproval = { jobId: string; at: string | Date };

export type DashboardInput = {
  jobs: DashboardJob[];
  /** Quote total by job id (from loadQuoteTotals). */
  quotes: Map<string, DashboardQuote>;
  /** The job id of every proof that is sent and not yet answered (one entry per proof). */
  sentProofJobIds: string[];
  approvals: DashboardApproval[];
  now: Date;
};

export type DashboardFigures = {
  workInProgressMinor: number;
  workInProgressJobs: number;
  /** Jobs in progress whose quote has something that couldn't be priced (so the total is low). */
  workInProgressUnpriced: number;
  quotesWaiting: number;
  proofsWaiting: number;
  installsThisWeek: number;
  overdue: number;
  week: { start: string; end: string };
  thisMonth: { month: string; approvedMinor: number; jobs: number };
  lastMonth: { month: string; approvedMinor: number; jobs: number };
};

function dayNumber(date: string): number {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
}

function fromDayNumber(n: number): string {
  return new Date(n * 86_400_000).toISOString().slice(0, 10);
}

/** Monday to Sunday of the week holding `today` (YYYY-MM-DD, shop time), both ends included. */
export function weekOf(today: string): { start: string; end: string } {
  const day = dayNumber(today);
  const sinceMonday = (new Date(day * 86_400_000).getUTCDay() + 6) % 7;
  return { start: fromDayNumber(day - sinceMonday), end: fromDayNumber(day - sinceMonday + 6) };
}

/** The month (YYYY-MM) a moment falls in, in Brisbane time. */
export function brisbaneMonth(at: string | Date): string {
  return todayInBrisbane(new Date(at)).slice(0, 7);
}

/** The month before a YYYY-MM month. */
export function previousMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

/** "December 2026" for "2026-12". */
export function monthName(month: string): string {
  return new Intl.DateTimeFormat("en-AU", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
}

/**
 * The six owner dashboard numbers. A job's approved $ counts in the month its customer first approved
 * a proof (later revisions approved again don't count twice). Cancelled jobs never count.
 */
export function dashboardFigures({ jobs, quotes, sentProofJobIds, approvals, now }: DashboardInput): DashboardFigures {
  const today = todayInBrisbane(now);
  const week = weekOf(today);
  const thisMonth = today.slice(0, 7);
  const lastMonth = previousMonth(thisMonth);
  const byId = new Map(jobs.map((j) => [j.id, j]));

  let workInProgressMinor = 0;
  let workInProgressJobs = 0;
  let workInProgressUnpriced = 0;
  let installsThisWeek = 0;
  let overdue = 0;
  for (const job of jobs) {
    if (DONE.includes(job.status)) continue;
    const quote = quotes.get(job.id);
    if (quote) {
      workInProgressMinor += quote.totalMinor;
      workInProgressJobs += 1;
      if (!quote.complete) workInProgressUnpriced += 1;
    }
    if (job.installDate && job.installDate >= week.start && job.installDate <= week.end) installsThisWeek += 1;
    if (dueFlag(job.dueDate, job.status, today) === "overdue") overdue += 1;
  }

  const firstApproval = new Map<string, number>();
  for (const a of approvals) {
    const at = new Date(a.at).getTime();
    const seen = firstApproval.get(a.jobId);
    if (seen === undefined || at < seen) firstApproval.set(a.jobId, at);
  }
  const months = { [thisMonth]: { approvedMinor: 0, jobs: 0 }, [lastMonth]: { approvedMinor: 0, jobs: 0 } };
  for (const [jobId, at] of firstApproval) {
    const job = byId.get(jobId);
    const bucket = months[brisbaneMonth(new Date(at))];
    if (!job || job.status === "cancelled" || !bucket) continue;
    bucket.approvedMinor += quotes.get(jobId)?.totalMinor ?? 0;
    bucket.jobs += 1;
  }

  return {
    workInProgressMinor,
    workInProgressJobs,
    workInProgressUnpriced,
    quotesWaiting: jobs.filter((j) => j.status === "quoted").length,
    proofsWaiting: sentProofJobIds.filter((id) => {
      const job = byId.get(id);
      return job !== undefined && !DONE.includes(job.status);
    }).length,
    installsThisWeek,
    overdue,
    week,
    thisMonth: { month: thisMonth, ...months[thisMonth] },
    lastMonth: { month: lastMonth, ...months[lastMonth] },
  };
}

/** "Up $1,200.00 on last month" / "Down …" / "Same as last month", given a money formatter. */
export function monthChange(thisMinor: number, lastMinor: number, format: (minor: number) => string): string {
  const diff = thisMinor - lastMinor;
  if (diff === 0) return "Same as last month";
  return `${diff > 0 ? "Up" : "Down"} ${format(Math.abs(diff))} on last month`;
}
