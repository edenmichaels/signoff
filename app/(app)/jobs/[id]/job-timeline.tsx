import type { LucideIcon } from "lucide-react";
import { Banknote, Calculator, CircleCheck, Eye, FilePlus2, MessageSquareWarning, PackageCheck, PenTool, Replace, Send, ShoppingCart, Truck } from "lucide-react";
import { HelpTip } from "@/components/help";
import { buildTimeline, formatTimelineWhen, timelineAccess, type TimelineEvent, type TimelineKind, type TimelineSource } from "@/lib/jobs/timeline";
import type { Role } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

const SHOWN = 10;

const ICONS: Record<TimelineKind, LucideIcon> = {
  job_created: FilePlus2,
  quote_started: Calculator,
  proof_started: PenTool,
  proof_sent: Send,
  proof_viewed: Eye,
  changes_requested: MessageSquareWarning,
  proof_approved: CircleCheck,
  proof_replaced: Replace,
  order_made: ShoppingCart,
  order_sent: Truck,
  order_arrived: PackageCheck,
  deposit_paid: Banknote,
};

/** Everything that happened on a job, newest first, from records that already exist (BRAINSTORM N2). */
export async function JobTimeline({ jobId, shopId, role, currency }: { jobId: string; shopId: string; role: Role; currency: string }) {
  const access = timelineAccess(role);
  const supabase = await createClient();
  const [{ data: job }, quote, proofs, approvals, orders] = await Promise.all([
    supabase.from("jobs").select("created_at, deposit_paid_at, deposit_paid_amount").eq("id", jobId).eq("shop_id", shopId).maybeSingle(),
    access.money ? supabase.from("quotes").select("created_at").eq("job_id", jobId).eq("shop_id", shopId).maybeSingle().then((r) => r.data) : null,
    loadProofs(supabase, jobId, shopId, access.customer),
    loadApprovals(supabase, jobId, shopId, access.customer),
    access.orders ? loadOrders(supabase, jobId, shopId) : [],
  ]);
  if (!job) return null;

  const source: TimelineSource = {
    job: {
      createdAt: job.created_at,
      depositPaidAt: access.money ? job.deposit_paid_at : null,
      depositPaidMinor: access.money ? job.deposit_paid_amount : null,
    },
    quote: quote ? { createdAt: quote.created_at } : null,
    proofs,
    approvals,
    orders,
  };
  const events = buildTimeline(source, access, currency);
  const first = events.slice(0, SHOWN);
  const rest = events.slice(SHOWN);

  return (
    <section aria-labelledby="timeline-h" className="flex flex-col gap-3">
      <div className="flex items-center gap-1.5">
        <h2 id="timeline-h" className="font-heading text-xl font-bold">
          Timeline
        </h2>
        <HelpTip label="the timeline">
          What has happened on this job, newest first. Stage changes made on the Jobs board aren&rsquo;t recorded, so only the ones a proof
          causes show here.
        </HelpTip>
      </div>
      <ol className="flex flex-col">{first.map(row)}</ol>
      {rest.length > 0 ? (
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline">
            <span className="group-open:hidden">Show all {events.length}</span>
            <span className="hidden group-open:inline">Show fewer</span>
          </summary>
          <ol className="flex flex-col">{rest.map(row)}</ol>
        </details>
      ) : null}
    </section>
  );
}

function row(e: TimelineEvent) {
  const Icon = ICONS[e.kind];
  return (
    <li key={e.id} className="flex gap-3 border-b border-line py-2 last:border-b-0">
      <Icon size={18} aria-hidden className="mt-0.5 shrink-0" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <p>
          <span className="font-semibold">{e.text}</span>
          <span className="text-muted">
            {" · "}
            <time dateTime={e.at}>{formatTimelineWhen(e.at)}</time>
          </span>
        </p>
        {e.comment ? <p className="whitespace-pre-wrap break-words text-muted">&ldquo;{e.comment}&rdquo;</p> : null}
      </div>
    </li>
  );
}

type Client = Awaited<ReturnType<typeof createClient>>;

async function loadProofs(supabase: Client, jobId: string, shopId: string, withLinks: boolean): Promise<TimelineSource["proofs"]> {
  // Approval links are staff-only (not installers), so only ask for them when the role can see them.
  if (withLinks) {
    const { data } = await supabase
      .from("proofs")
      .select("id, revision, status, created_at, updated_at, approval_links(created_at)")
      .eq("job_id", jobId)
      .eq("shop_id", shopId);
    return (data ?? []).map((p) => ({
      id: p.id,
      revision: p.revision,
      status: p.status,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
      sentAt: p.approval_links.map((l) => l.created_at),
    }));
  }
  const { data } = await supabase.from("proofs").select("id, revision, status, created_at, updated_at").eq("job_id", jobId).eq("shop_id", shopId);
  return (data ?? []).map((p) => ({ id: p.id, revision: p.revision, status: p.status, createdAt: p.created_at, updatedAt: p.updated_at, sentAt: [] }));
}

async function loadApprovals(supabase: Client, jobId: string, shopId: string, withCustomer: boolean): Promise<TimelineSource["approvals"]> {
  if (withCustomer) {
    const { data } = await supabase
      .from("approval_events")
      .select("id, action, customer_name, comment, created_at, proof:proofs!inner(revision, job_id)")
      .eq("proof.job_id", jobId)
      .eq("shop_id", shopId)
      .order("created_at", { ascending: false })
      .limit(500);
    return (data ?? []).map((e) => ({ id: e.id, revision: e.proof.revision, action: e.action, customerName: e.customer_name, comment: e.comment, at: e.created_at }));
  }
  // Installers: only that a revision was approved or sent back, no views, names or comments.
  const { data } = await supabase
    .from("approval_events")
    .select("id, action, created_at, proof:proofs!inner(revision, job_id)")
    .eq("proof.job_id", jobId)
    .eq("shop_id", shopId)
    .neq("action", "viewed")
    .order("created_at", { ascending: false })
    .limit(200);
  return (data ?? []).map((e) => ({ id: e.id, revision: e.proof.revision, action: e.action, customerName: null, comment: null, at: e.created_at }));
}

async function loadOrders(supabase: Client, jobId: string, shopId: string): Promise<TimelineSource["orders"]> {
  const { data } = await supabase
    .from("job_materials")
    .select(
      "created_at, order_line:material_order_lines(created_at, order:material_orders(id, sent_at, sent_via, received_at, supplier:suppliers(name)))",
    )
    .eq("job_id", jobId)
    .eq("shop_id", shopId)
    .not("order_line_id", "is", null);
  // Orders are shared between jobs, so "put on an order" can't be before this job's material or its order line existed.
  const byOrder = new Map<string, TimelineSource["orders"][number]>();
  for (const m of data ?? []) {
    const line = m.order_line;
    const order = line?.order;
    if (!line || !order) continue;
    const joined = line.created_at > m.created_at ? line.created_at : m.created_at;
    const seen = byOrder.get(order.id);
    if (seen) {
      if (joined < seen.madeAt) seen.madeAt = joined;
      continue;
    }
    byOrder.set(order.id, {
      id: order.id,
      supplier: order.supplier?.name ?? "the supplier",
      madeAt: joined,
      sentAt: order.sent_at,
      sentVia: order.sent_via,
      receivedAt: order.received_at,
    });
  }
  return [...byOrder.values()];
}
