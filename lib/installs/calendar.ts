import { z } from "zod";
import { todayInBrisbane } from "@/lib/jobs/due";

/**
 * Install calendar dates (G12, N6). Every date is a plain shop-time (Brisbane) day as "YYYY-MM-DD",
 * so the maths runs on UTC midnights and never shifts a day. Weeks run Monday to Sunday.
 */

const DAY_MS = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_MONTH = /^\d{4}-\d{2}$/;

/** True for a real calendar day like "2026-12-14" (not "2026-02-30"). */
export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

/** The install day typed into the booking form: a real date in a sensible range, or empty to clear it. */
export const installDateSchema = z
  .string()
  .trim()
  .refine((v) => v === "" || (isIsoDate(v) && v >= "2000-01-01" && v <= "2100-12-31"), {
    message: "Pick a real date, or press Clear to take the booking off.",
  })
  .transform((v) => (v === "" ? null : v));

function toMs(date: string): number {
  return Date.parse(`${date}T00:00:00Z`);
}

function fromMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return fromMs(toMs(date) + days * DAY_MS);
}

/** The Monday on or before this day. */
export function mondayOf(date: string): string {
  const weekday = new Date(toMs(date)).getUTCDay(); // 0 = Sunday
  return addDays(date, -((weekday + 6) % 7));
}

/** The Monday a ?week= link points at; anything missing or wrong means this week (in Brisbane). */
export function weekStartFromParam(param: string | string[] | undefined, now: Date = new Date()): string {
  const value = typeof param === "string" ? param : "";
  return mondayOf(isIsoDate(value) ? value : todayInBrisbane(now));
}

/** Monday to Sunday starting at weekStart. */
export function weekDays(weekStart: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}

/** The "YYYY-MM" a ?month= link points at; anything missing or wrong means this month (in Brisbane). */
export function monthFromParam(param: string | string[] | undefined, now: Date = new Date()): string {
  const value = typeof param === "string" ? param : "";
  if (ISO_MONTH.test(value) && isIsoDate(`${value}-01`)) return value;
  return todayInBrisbane(now).slice(0, 7);
}

export function addMonths(month: string, months: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + months, 1));
  return d.toISOString().slice(0, 7);
}

export type GridDay = { date: string; inMonth: boolean };

/** Whole Monday-to-Sunday weeks covering the month, with days from the months either side marked. */
export function monthGrid(month: string): GridDay[][] {
  const first = `${month}-01`;
  const last = addDays(`${addMonths(month, 1)}-01`, -1);
  const weeks: GridDay[][] = [];
  for (let start = mondayOf(first); start <= last; start = addDays(start, 7)) {
    weeks.push(weekDays(start).map((date) => ({ date, inMonth: date.startsWith(month) })));
  }
  return weeks;
}

const dayFormat = new Intl.DateTimeFormat("en-AU", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const longDayFormat = new Intl.DateTimeFormat("en-AU", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("en-AU", { month: "long", year: "numeric", timeZone: "UTC" });

/** "Mon 14 Dec". */
export function dayLabel(date: string): string {
  return dayFormat.format(new Date(toMs(date))).replace(",", "");
}

/** "Monday 14 December", for screen readers and the booking buttons. */
export function longDayLabel(date: string): string {
  return longDayFormat.format(new Date(toMs(date))).replace(",", "");
}

/** "December 2026". */
export function monthLabel(month: string): string {
  return monthFormat.format(new Date(toMs(`${month}-01`)));
}

/** "14 – 20 Dec 2026", or "28 Dec 2026 – 3 Jan 2027" across a year end. */
export function weekLabel(weekStart: string): string {
  const end = addDays(weekStart, 6);
  const [sy, sm, sd] = weekStart.split("-").map(Number);
  const [ey, em, ed] = end.split("-").map(Number);
  const mon = (m: number) => ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1];
  if (sy !== ey) return `${sd} ${mon(sm)} ${sy} – ${ed} ${mon(em)} ${ey}`;
  if (sm !== em) return `${sd} ${mon(sm)} – ${ed} ${mon(em)} ${ey}`;
  return `${sd} – ${ed} ${mon(em)} ${ey}`;
}
