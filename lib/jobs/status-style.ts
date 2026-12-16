import type { JobStatus } from "./status";

/**
 * Each status as a solid "vinyl chip" (UI overhaul): its stage colour with white text, or ink text on the
 * yellow In production chip, all WCAG AA. Full class strings so Tailwind keeps them. Always show the status
 * word as well: colour is only a scanning aid.
 */
export const JOB_STATUS_PILL: Record<JobStatus, string> = {
  enquiry: "border-transparent bg-stage-enquiry text-white",
  quoted: "border-transparent bg-stage-quoted text-white",
  proofing: "border-transparent bg-stage-proofing text-white",
  approved: "border-transparent bg-stage-approved text-white",
  in_production: "border-transparent bg-stage-in_production text-on-highlight",
  installed: "border-transparent bg-stage-installed text-white",
  invoiced: "border-transparent bg-stage-invoiced text-white",
  cancelled: "border-transparent bg-stage-cancelled text-white",
};

/** A small coloured dot for each status, e.g. beside a board column heading. */
export const JOB_STATUS_DOT: Record<JobStatus, string> = {
  enquiry: "bg-stage-enquiry",
  quoted: "bg-stage-quoted",
  proofing: "bg-stage-proofing",
  approved: "bg-stage-approved",
  in_production: "bg-stage-in_production",
  installed: "bg-stage-installed",
  invoiced: "bg-stage-invoiced",
  cancelled: "bg-stage-cancelled",
};

/**
 * A 4px left edge on a board card in its status colour, red when the job is overdue whatever its status.
 * Shades are dark enough to stand out on white (3:1); the status and "Overdue" words are always shown too.
 */
export const JOB_STATUS_EDGE: Record<JobStatus, string> = {
  enquiry: "border-l-stage-enquiry",
  quoted: "border-l-stage-quoted",
  proofing: "border-l-stage-proofing",
  approved: "border-l-stage-approved",
  in_production: "border-l-stage-in_production",
  installed: "border-l-stage-installed",
  invoiced: "border-l-stage-invoiced",
  cancelled: "border-l-stage-cancelled",
};

export const OVERDUE_EDGE = "border-l-red-700";

export function cardEdgeClass(status: JobStatus, overdue: boolean): string {
  return `border-l-4 ${overdue ? OVERDUE_EDGE : JOB_STATUS_EDGE[status]}`;
}

/** Classes for a status pill: shape plus the status colour. */
export function statusPillClass(status: JobStatus): string {
  return `rounded-md border px-2.5 py-1 text-sm font-bold ${JOB_STATUS_PILL[status]}`;
}
