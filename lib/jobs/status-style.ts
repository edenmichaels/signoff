import type { JobStatus } from "./status";

/**
 * Pill colours for each job status: light background, dark text (WCAG AA), border so the
 * pill still stands out on white. Full class strings so Tailwind keeps them. Always show
 * the status word as well: colour is only a scanning aid.
 */
export const JOB_STATUS_PILL: Record<JobStatus, string> = {
  enquiry: "border-stone-300 bg-stone-100 text-stone-800",
  quoted: "border-sky-300 bg-sky-100 text-sky-900",
  proofing: "border-violet-300 bg-violet-100 text-violet-900",
  approved: "border-green-300 bg-green-100 text-green-900",
  in_production: "border-amber-300 bg-amber-100 text-amber-900",
  installed: "border-teal-300 bg-teal-100 text-teal-900",
  invoiced: "border-slate-300 bg-slate-200 text-slate-800",
  cancelled: "border-red-300 bg-red-50 text-red-900",
};

/** A small coloured dot for each status, e.g. beside a board column heading. */
export const JOB_STATUS_DOT: Record<JobStatus, string> = {
  enquiry: "bg-stone-400",
  quoted: "bg-sky-500",
  proofing: "bg-violet-500",
  approved: "bg-green-600",
  in_production: "bg-amber-500",
  installed: "bg-teal-500",
  invoiced: "bg-slate-500",
  cancelled: "bg-red-500",
};

/**
 * A 4px left edge on a board card in its status colour, red when the job is overdue whatever its status.
 * Shades are dark enough to stand out on white (3:1); the status and "Overdue" words are always shown too.
 */
export const JOB_STATUS_EDGE: Record<JobStatus, string> = {
  enquiry: "border-l-stone-500",
  quoted: "border-l-sky-600",
  proofing: "border-l-violet-600",
  approved: "border-l-green-600",
  in_production: "border-l-amber-600",
  installed: "border-l-teal-600",
  invoiced: "border-l-slate-500",
  cancelled: "border-l-red-500",
};

export const OVERDUE_EDGE = "border-l-red-700";

export function cardEdgeClass(status: JobStatus, overdue: boolean): string {
  return `border-l-4 ${overdue ? OVERDUE_EDGE : JOB_STATUS_EDGE[status]}`;
}

/** Classes for a status pill: shape plus the status colour. */
export function statusPillClass(status: JobStatus): string {
  return `rounded-full border px-3 py-1 text-sm font-semibold ${JOB_STATUS_PILL[status]}`;
}
