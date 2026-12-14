import type { Role } from "@/lib/shops/roles";
import { JOB_STATUS_LABELS, allowedNextStatuses, canMoveJob, type JobStatus } from "./status";

export type ProofStatus = "draft" | "sent" | "changes_requested" | "approved" | "superseded";

export type NextStepFacts = {
  role: Role;
  /** True when the job has a quote with a total. Null when the viewer can't see quotes. */
  hasQuote: boolean | null;
  /** The newest proof that hasn't been replaced, or null when there are none. */
  latestProof: { id: string; revision: string; status: ProofStatus } | null;
  hasApprovedProof: boolean;
  /** Materials worked out for the job, and how many still need buying. Null when the viewer can't see them. */
  materials: { total: number; toOrder: number } | null;
  /** Approved or in production and the deposit hasn't been recorded (owner/office only). */
  waitingForDeposit: boolean;
};

export type NextStep = {
  /** One plain sentence. */
  text: string;
  link?: { href: string; label: string };
  /** An extra reminder, e.g. the deposit. */
  note?: string;
};

const BOARD = { href: "/jobs", label: "Go to the Jobs board" };

/** What to do next on a job, for the "Next step" strip on the job page. Null when there's nothing to do. */
export function nextStep(job: { id: string; status: JobStatus }, facts: NextStepFacts): NextStep | null {
  if (facts.role === "installer") return installerStep(job.status, facts);
  const proofs = { href: `/jobs/${job.id}#proofs-h`, label: "Go to Proofs" };
  const quote = { href: `/jobs/${job.id}#quote-h`, label: "Go to Quote" };
  const checklist = { href: `/jobs/${job.id}#checklist-h`, label: "Go to the install checklist" };
  const office = facts.role === "owner" || facts.role === "office";
  const deposit = facts.waitingForDeposit ? "The deposit hasn't been paid yet. Mark it paid at the top once it's in." : undefined;

  switch (job.status) {
    case "enquiry":
      if (!office) return { text: "Waiting for the office to quote this job." };
      return facts.hasQuote
        ? { text: "Send the quote to the customer. The job moves to Quoted by itself.", link: quote }
        : { text: "Add quote lines below, then send the quote to the customer.", link: quote };
    case "quoted":
      return office
        ? { text: "Waiting for the customer to accept the quote. When they do, the job moves to Proofing by itself.", link: quote }
        : { text: "Waiting for the customer to accept the quote.", link: proofs };
    case "proofing":
      return proofStep(job.id, facts, proofs);
    case "approved": {
      const m = facts.materials;
      const materials = { href: `/jobs/${job.id}#materials-h`, label: "Go to Materials" };
      if (!m || !office) return { text: "Make the signs, then move the job to In production.", note: deposit };
      if (m.total === 0) return { text: "Work out materials and add them to orders.", link: materials, note: deposit };
      if (m.toOrder > 0) {
        return { text: `Add the ${m.toOrder === 1 ? "1 material" : `${m.toOrder} materials`} still to buy to orders.`, link: materials, note: deposit };
      }
      return { text: "Materials are sorted. Move the job to In production when work starts.", link: BOARD, note: deposit };
    }
    case "in_production":
      return { text: "Make the signs. On site, tick the install checklist and press Finish install.", link: checklist, note: deposit };
    case "installed":
      return office
        ? { text: "Make the invoice, then press Mark invoiced under Ready to invoice.", link: { href: "/dashboard#invoice-h", label: "Go to the Dashboard" } }
        : { text: "Installed. The office will invoice it." };
    case "invoiced":
      return null;
    case "cancelled":
      return { text: "This job is cancelled. To reopen it, move it back to Enquiry.", link: BOARD };
  }
}

function proofStep(jobId: string, facts: NextStepFacts, proofs: NextStep["link"]): NextStep {
  const p = facts.latestProof;
  if (!p) return { text: "Start a proof: upload the artwork and set its size.", link: proofs };
  const open = { href: `/jobs/${jobId}/proofs/${p.id}`, label: "Open the proof" };
  switch (p.status) {
    case "draft":
      return { text: `Finish Rev ${p.revision} and send it to the customer to approve.`, link: open };
    case "sent":
      return { text: `Waiting for the customer to approve Rev ${p.revision}.`, link: open };
    case "changes_requested":
      return { text: `The customer asked for changes to Rev ${p.revision}. Press "New revision" to make the next one.`, link: proofs };
    case "approved":
    case "superseded":
      return { text: `Rev ${p.revision} is approved. Move the job to Approved.`, link: BOARD };
  }
}

function installerStep(status: JobStatus, facts: NextStepFacts): NextStep | null {
  switch (status) {
    case "approved":
    case "in_production":
      return facts.hasApprovedProof
        ? { text: "Check the approved proof and job sheet before you install. When it's up, tick the checklist and press Finish install." }
        : { text: "No approved proof yet. Check with the office before installing." };
    case "installed":
    case "invoiced":
      return null;
    case "cancelled":
      return { text: "This job is cancelled. Don't install anything." };
    default:
      return { text: "Not ready to install yet: the customer hasn't approved the proof." };
  }
}

/**
 * What to do when a move on the board is refused, added after the reason. Empty when the reason
 * already says it all (or the refusal wasn't about the move itself, e.g. a network error).
 */
export function moveRefusedHelp(from: JobStatus, to: JobStatus, reason: string): string {
  const needsProof = canMoveJob(from, to, { hasApprovedProof: false });
  if (!needsProof.ok && needsProof.reason === reason && from === "proofing" && to === "approved") {
    return "Open the job, send the proof to the customer, and move it once they approve.";
  }
  const allowed = canMoveJob(from, to, { hasApprovedProof: true });
  if (!allowed.ok && allowed.reason === reason && from !== to) {
    const options = allowedNextStatuses(from).map((s) => JOB_STATUS_LABELS[s]);
    return `From ${JOB_STATUS_LABELS[from]} it can go to ${listOr(options)}.`;
  }
  return "";
}

function listOr(items: string[]): string {
  return items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} or ${items[items.length - 1]}`;
}
