import type { JobStatus } from "./status";

export type DueFlag = "overdue" | "due_soon";

/** Days ahead (after today) that still count as "due soon": today, tomorrow and the day after. */
const SOON_DAYS = 2;

/** Statuses where the job is done or off, so a due date no longer matters. */
const NO_FLAG: readonly JobStatus[] = ["installed", "invoiced", "cancelled"];

/** Today's date in shop time (Brisbane), as YYYY-MM-DD. */
export function todayInBrisbane(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Brisbane", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function dayNumber(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const ms = Date.parse(`${date}T00:00:00Z`);
  return Number.isNaN(ms) ? null : Math.round(ms / 86_400_000);
}

/** "overdue" if the due date has passed, "due_soon" if due today or within 2 days, else null. */
export function dueFlag(dueDate: string | null, status: JobStatus, today: string): DueFlag | null {
  if (!dueDate || NO_FLAG.includes(status)) return null;
  const due = dayNumber(dueDate);
  const now = dayNumber(today);
  if (due === null || now === null) return null;
  if (due < now) return "overdue";
  if (due - now <= SOON_DAYS) return "due_soon";
  return null;
}

export const DUE_FLAG_LABELS: Record<DueFlag, string> = { overdue: "Overdue", due_soon: "Due soon" };

/** Badge colours: red for overdue, amber for due soon (AA contrast; the word is always shown). */
export const DUE_FLAG_CLASSES: Record<DueFlag, string> = {
  overdue: "rounded-full border border-red-300 bg-red-100 px-2 py-0.5 text-sm font-semibold text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200",
  due_soon: "rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-sm font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200",
};
