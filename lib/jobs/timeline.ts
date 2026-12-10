import { formatMoney } from "@/lib/calc/money";
import { can, type Role } from "@/lib/shops/roles";

/**
 * Job timeline (BRAINSTORM N2, read-only half): one newest-first list of what happened on a job,
 * built from records that already exist. Nothing records job status moves on their own, so they
 * only show through the proof events that cause them (sent → Proofing, approved → Approved).
 */

export type TimelineKind =
  | "job_created"
  | "quote_started"
  | "proof_started"
  | "proof_sent"
  | "proof_viewed"
  | "changes_requested"
  | "proof_approved"
  | "proof_replaced"
  | "order_made"
  | "order_sent"
  | "order_arrived"
  | "deposit_paid";

export type TimelineEvent = {
  id: string;
  kind: TimelineKind;
  at: string;
  text: string;
  /** The customer's own words when they asked for changes (never shown to installers). */
  comment: string | null;
};

export type TimelineSource = {
  job: { createdAt: string; depositPaidAt: string | null; depositPaidMinor: number | null };
  quote: { createdAt: string } | null;
  proofs: { id: string; revision: string; status: string; createdAt: string; updatedAt: string; sentAt: string[] }[];
  approvals: { id: string; revision: string; action: "viewed" | "approved" | "changes_requested"; customerName: string | null; comment: string | null; at: string }[];
  orders: { id: string; supplier: string; madeAt: string; sentAt: string | null; sentVia: "email" | "phone" | null; receivedAt: string | null }[];
};

export type TimelineAccess = {
  /** Quote and deposit (prices are office work). */
  money: boolean;
  /** What the customer did on the approval page: views, names, comments. */
  customer: boolean;
  /** Supplier orders. */
  orders: boolean;
};

/** Same lines the job page already draws: installers see the proofs only, designers no money or orders. */
export function timelineAccess(role: Role): TimelineAccess {
  return { money: can.manageQuotes(role), customer: role !== "installer", orders: can.manageMaterials(role) };
}

/** Builds the timeline, newest first. Anything the role can't see is left out, whatever was passed in. */
export function buildTimeline(src: TimelineSource, access: TimelineAccess, currency: string): TimelineEvent[] {
  const out: TimelineEvent[] = [];
  const add = (id: string, kind: TimelineKind, at: string, text: string, comment: string | null = null) =>
    out.push({ id, kind, at, text, comment });

  add("job", "job_created", src.job.createdAt, "Job created");

  if (access.money && src.quote) add("quote", "quote_started", src.quote.createdAt, "Quote started");
  if (access.money && src.job.depositPaidAt) {
    const amount = src.job.depositPaidMinor == null ? "" : ` (${formatMoney(src.job.depositPaidMinor, currency)})`;
    add("deposit", "deposit_paid", src.job.depositPaidAt, `Deposit paid${amount}`);
  }

  for (const p of src.proofs) {
    add(`proof-${p.id}`, "proof_started", p.createdAt, `Rev ${p.revision} started`);
    // Links are staff-only, so installers get none and see no "sent" lines.
    if (access.customer) {
      [...p.sentAt].sort().forEach((at, i) => add(`sent-${p.id}-${i}`, "proof_sent", at, `Rev ${p.revision} ${i === 0 ? "sent" : "sent again"} to the customer`));
    }
    // A replaced proof can never change again, so its last update is when it was replaced.
    if (p.status === "superseded") add(`replaced-${p.id}`, "proof_replaced", p.updatedAt, `Rev ${p.revision} replaced by a newer revision`);
  }

  // Views: one line per revision (the first open), with the total, so repeat opens don't flood the list.
  const views = new Map<string, { id: string; at: string; count: number }>();
  for (const a of src.approvals) {
    if (a.action === "viewed") {
      const seen = views.get(a.revision);
      if (!seen) views.set(a.revision, { id: a.id, at: a.at, count: 1 });
      else views.set(a.revision, { id: a.at < seen.at ? a.id : seen.id, at: a.at < seen.at ? a.at : seen.at, count: seen.count + 1 });
      continue;
    }
    const by = access.customer && a.customerName ? ` by ${a.customerName}` : "";
    if (a.action === "approved") add(`approval-${a.id}`, "proof_approved", a.at, `Rev ${a.revision} approved${by}`);
    else add(`approval-${a.id}`, "changes_requested", a.at, `Changes asked for on Rev ${a.revision}${by}`, access.customer ? a.comment : null);
  }
  if (access.customer) {
    for (const [revision, v] of views) {
      const times = v.count === 1 ? "" : ` (${v.count} times in all)`;
      add(`viewed-${v.id}`, "proof_viewed", v.at, `Customer opened Rev ${revision}${times}`);
    }
  }

  if (access.orders) {
    for (const o of src.orders) {
      add(`order-${o.id}`, "order_made", o.madeAt, `Materials put on an order with ${o.supplier}`);
      if (o.sentAt) add(`order-sent-${o.id}`, "order_sent", o.sentAt, `Order ${o.sentVia === "phone" ? "phoned through" : "emailed"} to ${o.supplier}`);
      if (o.receivedAt) add(`order-in-${o.id}`, "order_arrived", o.receivedAt, `Order from ${o.supplier} arrived`);
    }
  }

  const order: Record<TimelineKind, number> = {
    job_created: 0,
    quote_started: 1,
    proof_started: 2,
    proof_replaced: 3,
    order_made: 4,
    proof_sent: 5,
    order_sent: 6,
    proof_viewed: 7,
    changes_requested: 8,
    proof_approved: 9,
    order_arrived: 10,
    deposit_paid: 11,
  };
  // Newest first. Same instant (sending or approving replaces the old rev in the same step): the later step goes on top.
  return out.sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || order[b.kind] - order[a.kind] || a.id.localeCompare(b.id));
}

/** "Tue 8 Dec, 2:14 pm" in Brisbane time. */
export function formatTimelineWhen(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Australia/Brisbane",
  }).formatToParts(new Date(iso));
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("weekday")} ${get("day")} ${get("month")}, ${get("hour")}:${get("minute")} ${get("dayPeriod").toLowerCase()}`;
}
