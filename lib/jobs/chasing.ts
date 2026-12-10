import { linkState } from "@/lib/approval/link-state";
import type { JobStatus } from "./status";

/** Days a job can sit in Quoted before it needs a call (research gap G8). */
export const QUOTED_CHASE_DAYS = 7;
/** Days a working proof link can go unanswered before it needs a call. */
export const PROOF_CHASE_DAYS = 3;

const DAY_MS = 86_400_000;
const DONE: readonly JobStatus[] = ["installed", "invoiced", "cancelled"];

export type ChaseJob = {
  id: string;
  jobNumber: string;
  title: string;
  customerName: string;
  status: JobStatus;
  /**
   * When the job entered its current status. There is no status history, so callers pass
   * jobs.updated_at: any edit moves it forward, so a job can show up late but never too early.
   */
  statusSince: string | Date;
};

export type ChaseLink = {
  jobId: string;
  revision: string;
  createdAt: string | Date;
  expiresAt: string | Date;
  revoked: boolean;
  /** The proof's status: only "sent" means the customer hasn't answered and it hasn't been replaced. */
  proofStatus: string;
  firstViewedAt: string | Date | null;
};

export type ChaseRow = {
  jobId: string;
  jobNumber: string;
  title: string;
  customerName: string;
  reason: string;
  /** What the wait is counted from; the list is sorted oldest first on this. */
  since: Date;
};

function daysBetween(from: Date, now: Date): number {
  return Math.floor((now.getTime() - from.getTime()) / DAY_MS);
}

function ago(days: number): string {
  if (days <= 0) return "today";
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

type Candidate = { reason: string; since: Date };

/**
 * Jobs someone should ring the customer about: quoted a week ago with no answer, or a proof
 * link that has been out for 3+ days without an answer. One row per job (the longest wait),
 * oldest first.
 */
export function needsChasing(jobs: readonly ChaseJob[], links: readonly ChaseLink[], now: Date): ChaseRow[] {
  const linksByJob = new Map<string, ChaseLink[]>();
  for (const l of links) linksByJob.set(l.jobId, [...(linksByJob.get(l.jobId) ?? []), l]);

  const rows: ChaseRow[] = [];
  for (const job of jobs) {
    if (DONE.includes(job.status)) continue;
    const candidates: Candidate[] = [];

    if (job.status === "quoted") {
      const since = new Date(job.statusSince);
      const days = daysBetween(since, now);
      if (days >= QUOTED_CHASE_DAYS) candidates.push({ reason: `Quoted ${ago(days)}, no answer yet`, since });
    }

    for (const link of linksByJob.get(job.id) ?? []) {
      if (link.proofStatus !== "sent" || linkState(link, now) !== "active") continue;
      const sent = new Date(link.createdAt);
      if (daysBetween(sent, now) < PROOF_CHASE_DAYS) continue;
      const reason = link.firstViewedAt
        ? `Proof Rev ${link.revision} opened ${ago(daysBetween(new Date(link.firstViewedAt), now))}, no answer`
        : `Proof Rev ${link.revision} sent ${ago(daysBetween(sent, now))}, not opened`;
      candidates.push({ reason, since: sent });
    }

    if (candidates.length === 0) continue;
    const worst = candidates.reduce((a, b) => (b.since.getTime() < a.since.getTime() ? b : a));
    rows.push({ jobId: job.id, jobNumber: job.jobNumber, title: job.title, customerName: job.customerName, ...worst });
  }
  return rows.sort((a, b) => a.since.getTime() - b.since.getTime() || a.jobNumber.localeCompare(b.jobNumber, undefined, { numeric: true }));
}
