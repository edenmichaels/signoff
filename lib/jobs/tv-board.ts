import type { JobStatus } from "./status";

/** "This week" on the TV board: today and the next 6 days. Overdue jobs are always included. */
const WEEK_DAYS = 6;

/** Done or off: these never show on the TV board. */
const DONE: readonly JobStatus[] = ["installed", "invoiced", "cancelled"];

type TvJob = { jobNumber: string; status: JobStatus; dueDate: string | null };

export type TvRow<T> = T & { overdue: boolean; dueLabel: string };

function dayNumber(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const ms = Date.parse(`${date}T00:00:00Z`);
  return Number.isNaN(ms) ? null : Math.round(ms / 86_400_000);
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Today", "Tomorrow", or "Fri 12 Dec"; "No date" when there isn't one. `today` is YYYY-MM-DD shop time. */
export function tvDueLabel(dueDate: string | null, today: string): string {
  const due = dueDate ? dayNumber(dueDate) : null;
  if (due === null || dueDate === null) return "No date";
  const now = dayNumber(today);
  if (now !== null && due === now) return "Today";
  if (now !== null && due === now + 1) return "Tomorrow";
  const d = new Date(`${dueDate}T00:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

function byDue(a: TvJob, b: TvJob): number {
  if (a.dueDate !== b.dueDate) {
    if (a.dueDate === null) return 1;
    if (b.dueDate === null) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  }
  return a.jobNumber.localeCompare(b.jobNumber, undefined, { numeric: true });
}

/**
 * The two TV board columns, each soonest due first (no date last, ties by job number):
 * - inProduction: every job in production.
 * - dueThisWeek: jobs not yet installed (and not in production, so nothing shows twice) that are
 *   overdue or due within the next 7 days.
 */
export function tvBoard<T extends TvJob>(jobs: readonly T[], today: string): { inProduction: TvRow<T>[]; dueThisWeek: TvRow<T>[] } {
  const now = dayNumber(today);
  const row = (j: T): TvRow<T> => {
    const due = j.dueDate ? dayNumber(j.dueDate) : null;
    return { ...j, overdue: due !== null && now !== null && due < now, dueLabel: tvDueLabel(j.dueDate, today) };
  };
  const inProduction = jobs.filter((j) => j.status === "in_production").sort(byDue).map(row);
  const dueThisWeek = jobs
    .filter((j) => {
      if (j.status === "in_production" || DONE.includes(j.status)) return false;
      const due = j.dueDate ? dayNumber(j.dueDate) : null;
      return due !== null && now !== null && due - now <= WEEK_DAYS;
    })
    .sort(byDue)
    .map(row);
  return { inProduction, dueThisWeek };
}

/** Clock time in shop time (Brisbane), e.g. "7:42 am". */
export function brisbaneClock(now: Date): string {
  return new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Brisbane", hour: "numeric", minute: "2-digit", hour12: true })
    .format(now)
    .replace(/\s/g, " ")
    .toLowerCase();
}
