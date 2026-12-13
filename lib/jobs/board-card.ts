import { JOB_TYPE_LABELS } from "@/lib/jobs/job-type";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-09" → "9 Dec", with the year only when it isn't this year's ("9 Dec 2027"). Bad input comes back as is. */
export function shortDate(date: string, today: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const month = m ? MONTHS[Number(m[2]) - 1] : undefined;
  if (!m || !month) return date;
  const day = `${Number(m[3])} ${month}`;
  return today.startsWith(`${m[1]}-`) ? day : `${day} ${m[1]}`;
}

/**
 * Up to two initials for the assignee circle. Team members are known by email, so "jo.smith@shop.com" → "JS"
 * and "eden@shop.com" → "E". Falls back to "?" when there's nothing to use.
 */
export function initials(name: string): string {
  const local = name.split("@")[0] ?? "";
  const words = local.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const letters = words.slice(0, 2).map((w) => w.charAt(0).toUpperCase());
  return letters.join("") || "?";
}

export type BoardMaterialLine = { inRack: boolean; orderStatus: string | null };

/**
 * True when the job's materials are sorted: at least one line is on a sent (or received) supplier order and
 * every other line is already in the rack. Lines on a draft order haven't been ordered yet.
 */
export function materialsOrdered(lines: readonly BoardMaterialLine[]): boolean {
  const onOrder = (l: BoardMaterialLine) => l.orderStatus === "sent" || l.orderStatus === "received";
  return lines.some(onOrder) && lines.every((l) => l.inRack || onOrder(l));
}

/** What a car job's card says about the vehicle: its make and model, or "Car / vehicle" if not filled in. Null for signs. */
export function vehicleLabel(job: { job_type: string; vehicle_make_model: string | null }): string | null {
  if (job.job_type !== "vehicle") return null;
  return job.vehicle_make_model ?? JOB_TYPE_LABELS.vehicle;
}
