import { escapeHtml, type Email } from "@/lib/approval/emails";
import type { JobStatus } from "@/lib/jobs/status";

/** Plain functions for the owner's Monday "what's on" email (BRAINSTORM N14). Sending happens in the cron route. */

export type WeeklyJob = {
  id: string;
  jobNumber: string;
  title: string;
  customerName: string;
  status: JobStatus;
  /** YYYY-MM-DD, or null when the job has no due date. */
  dueDate: string | null;
  /** A proof is with the customer and they haven't answered yet. */
  proofSent: boolean;
  /** From isWaitingForDeposit (lib/jobs/deposit-status). */
  waitingForDeposit: boolean;
};

export type WeeklyRow = { id: string; jobNumber: string; title: string; customerName: string; note: string };

export type WeeklyBuckets = {
  dueThisWeek: WeeklyRow[];
  overdue: WeeklyRow[];
  waitingOnCustomers: WeeklyRow[];
  depositsUnpaid: WeeklyRow[];
};

/** Jobs listed per section; the rest are counted with a pointer to the board. */
export const MAX_ROWS_PER_SECTION = 15;

const DONE: readonly JobStatus[] = ["installed", "invoiced", "cancelled"];
const DAY_MS = 86_400_000;

function dayNumber(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const ms = Date.parse(`${date}T00:00:00Z`);
  return Number.isNaN(ms) ? null : Math.round(ms / DAY_MS);
}

/** "Mon 14 Dec" for a YYYY-MM-DD date. */
export function shortDay(date: string): string {
  return new Intl.DateTimeFormat("en-AU", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`))
    .replace(",", "");
}

function row(j: WeeklyJob, note: string): WeeklyRow {
  return { id: j.id, jobNumber: j.jobNumber, title: j.title, customerName: j.customerName, note };
}

function byJobNumber(a: WeeklyJob, b: WeeklyJob) {
  return a.jobNumber.localeCompare(b.jobNumber, undefined, { numeric: true });
}

/**
 * Sorts open jobs into the four sections. `today` is the Brisbane date (YYYY-MM-DD); "this week" is today and the
 * next 6 days, so on a Monday it's Monday to Sunday. Installed, invoiced and cancelled jobs are left out.
 */
export function weeklyBuckets(jobs: readonly WeeklyJob[], today: string): WeeklyBuckets {
  const now = dayNumber(today);
  const open = jobs.filter((j) => !DONE.includes(j.status));
  const due = (j: WeeklyJob) => (j.dueDate ? dayNumber(j.dueDate) : null);
  const byDue = (a: WeeklyJob, b: WeeklyJob) => (due(a) ?? 0) - (due(b) ?? 0) || byJobNumber(a, b);

  const dated = now === null ? [] : open.filter((j) => due(j) !== null).sort(byDue);
  const overdue = dated.filter((j) => due(j)! < now!);
  const thisWeek = dated.filter((j) => due(j)! >= now! && due(j)! <= now! + 6);

  const waiting = open
    .filter((j) => j.status === "quoted" || j.proofSent)
    .sort(byJobNumber)
    .map((j) => row(j, j.proofSent ? "Proof sent, no answer yet" : "Quote sent, no answer yet"));

  return {
    dueThisWeek: thisWeek.map((j) => row(j, `Due ${shortDay(j.dueDate!)}`)),
    overdue: overdue.map((j) => row(j, `Was due ${shortDay(j.dueDate!)}`)),
    waitingOnCustomers: waiting,
    depositsUnpaid: open.filter((j) => j.waitingForDeposit).sort(byJobNumber).map((j) => row(j, "Deposit not paid")),
  };
}

export function isQuietWeek(b: WeeklyBuckets): boolean {
  return !b.dueThisWeek.length && !b.overdue.length && !b.waitingOnCustomers.length && !b.depositsUnpaid.length;
}

const SECTIONS: { key: keyof WeeklyBuckets; heading: string; empty: string }[] = [
  { key: "overdue", heading: "Overdue", empty: "Nothing overdue." },
  { key: "dueThisWeek", heading: "Due this week", empty: "Nothing due this week." },
  { key: "waitingOnCustomers", heading: "Waiting on customers", empty: "No quotes or proofs waiting." },
  { key: "depositsUnpaid", heading: "Deposits not paid", empty: "No deposits outstanding." },
];

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

export function weeklySummaryEmail(p: { shopName: string; baseUrl: string; today: string; buckets: WeeklyBuckets }): Email {
  const boardUrl = `${p.baseUrl}/jobs`;
  const jobUrl = (id: string) => `${p.baseUrl}/jobs/${id}`;
  const b = p.buckets;
  const subject = `What's on this week: ${b.dueThisWeek.length} due, ${b.overdue.length} overdue (${p.shopName})`;
  const lead = `Here's the week ahead for ${p.shopName}, as at ${shortDay(p.today)}.`;

  const textParts: string[] = ["Hi,", "", lead, ""];
  const htmlParts: string[] = [`<p style="margin:0 0 16px">Hi,</p>`, `<p style="margin:0 0 16px">${escapeHtml(lead)}</p>`];
  for (const s of SECTIONS) {
    const rows = b[s.key];
    const shown = rows.slice(0, MAX_ROWS_PER_SECTION);
    const more = rows.length - shown.length;
    const heading = `${s.heading} (${rows.length})`;
    const moreLine = more > 0 ? `and ${plural(more, "more job")} on the board` : null;

    textParts.push(heading.toUpperCase());
    if (!rows.length) textParts.push(s.empty);
    for (const r of shown) textParts.push(`- ${r.jobNumber} ${r.title}${r.customerName ? `, ${r.customerName}` : ""}: ${r.note}`);
    if (moreLine) textParts.push(`- ${moreLine}`);
    textParts.push("");

    htmlParts.push(`<h2 style="margin:24px 0 8px;font-size:18px">${escapeHtml(heading)}</h2>`);
    if (!rows.length) htmlParts.push(`<p style="margin:0 0 16px;color:#57534e">${escapeHtml(s.empty)}</p>`);
    else {
      const items = shown.map(
        (r) =>
          `<li style="margin:0 0 6px"><a href="${escapeHtml(jobUrl(r.id))}" style="color:#1c1917;font-weight:bold">${escapeHtml(r.jobNumber)} ${escapeHtml(r.title)}</a>${r.customerName ? `, ${escapeHtml(r.customerName)}` : ""}: ${escapeHtml(r.note)}</li>`,
      );
      if (moreLine) items.push(`<li style="margin:0 0 6px">${escapeHtml(moreLine)}</li>`);
      htmlParts.push(`<ul style="margin:0 0 16px;padding-left:20px">${items.join("")}</ul>`);
    }
  }
  textParts.push(`Open the board: ${boardUrl}`, "", "SignOff");

  const button = `<p style="margin:24px 0"><a href="${escapeHtml(boardUrl)}" style="background:#C2410C;color:#fff;padding:14px 22px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">Open the board</a></p>`;
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#fafaf9;font-family:Arial,sans-serif;color:#1c1917;font-size:16px;line-height:1.5"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e7e5e4;border-radius:12px;padding:24px">${htmlParts.join("")}${button}</div></body></html>`;
  return { subject, text: textParts.join("\n"), html };
}
