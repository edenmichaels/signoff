import type { Metadata } from "next";
import Link from "next/link";
import { HintBar } from "@/components/help";
import { InstallCard } from "@/components/install-app";
import { formatMoney } from "@/lib/calc/money";
import { requireShop } from "@/lib/data/session";
import { materialsOrdered, vehicleLabel } from "@/lib/jobs/board-card";
import { needsChasing, type ChaseLink } from "@/lib/jobs/chasing";
import { isWaitingForDeposit } from "@/lib/jobs/deposit-status";
import { installerJobList } from "@/lib/jobs/installer-list";
import { checklist, type Checklist } from "@/lib/onboarding/checklist";
import { loadQuoteTotals, type JobQuoteTotal } from "@/lib/quotes/load";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { GetStarted } from "./get-started";
import { InstallerJobList } from "./installer-job-list";
import { JobsBoard, type BoardJob } from "./jobs-board";
import { NeedsChasing } from "./needs-chasing";

export const metadata: Metadata = { title: "Jobs" };

export default async function JobsPage() {
  const { id: userId, active } = await requireShop();
  const supabase = await createClient();
  if (active.role === "installer") return <InstallerJobsPage shopId={active.shop.id} userId={userId} />;
  const officeView = can.manageQuotes(active.role);
  const now = new Date();
  const [{ data: jobs, error: jobsError }, { data: members }, quoteTotals, chaseLinks, setupCounts] = await Promise.all([
    supabase
      .from("jobs")
      .select(
        "id, job_number, title, status, due_date, assigned_to, deposit_paid_at, updated_at, job_type, vehicle_make_model, customer:customers(name), proofs(status), materials:job_materials(in_rack, order_line:material_order_lines(order:material_orders(status)))",
      )
      .eq("shop_id", active.shop.id)
      .order("created_at", { ascending: false })
      .limit(500),
    supabase.from("shop_members").select("user_id, email").eq("shop_id", active.shop.id),
    officeView ? loadQuoteTotals(supabase, active.shop) : Promise.resolve(new Map<string, JobQuoteTotal>()),
    officeView ? loadChaseLinks(active.shop.id, now) : Promise.resolve([]),
    active.role === "owner" ? loadSetupCounts(active.shop.id) : Promise.resolve(null),
  ]);

  // Owners only. If any count couldn't be loaded the card is left out and the board still shows.
  const setup: Checklist | null =
    setupCounts && !jobsError
      ? checklist({
          address: active.shop.address,
          labourRateMinor: active.shop.labour_rate_minor,
          markupPct: active.shop.markup_pct,
          logoPath: active.shop.logo_path,
          ...setupCounts,
          jobCount: jobs?.length ?? 0,
          newestJobId: jobs?.[0]?.id ?? null,
        })
      : null;

  const people = Object.fromEntries((members ?? []).map((m) => [m.user_id, m.email ?? "Team member"]));
  const boardJobs: BoardJob[] = (jobs ?? []).map((j) => {
    const quote = quoteTotals.get(j.id);
    return {
      id: j.id,
      jobNumber: j.job_number,
      title: j.title,
      status: j.status,
      dueDate: j.due_date,
      customerName: j.customer?.name ?? "",
      vehicle: vehicleLabel(j),
      assignedTo: j.assigned_to,
      assignedName: j.assigned_to ? (people[j.assigned_to] ?? "Team member") : null,
      quoteTotal: quote ? `${formatMoney(quote.totalMinor, active.shop.currency)}${quote.complete ? "" : " (not all priced)"}` : null,
      quoteTotalMinor: quote?.totalMinor ?? null,
      quoteComplete: quote?.complete ?? true,
      // quoteTotals is empty for anyone but owner/office, so only they see this.
      waitingForDeposit: isWaitingForDeposit({
        status: j.status,
        quoteTotalMinor: quote?.totalMinor ?? null,
        depositPercent: active.shop.deposit_percent,
        depositPaidAt: j.deposit_paid_at,
      }),
      proofApproved: j.proofs.some((p) => p.status === "approved"),
      proofSent: j.proofs.some((p) => p.status === "sent"),
      // Money and supplier orders are owner/office business (other roles can't see orders anyway).
      depositPaid: officeView && Boolean(j.deposit_paid_at),
      materialsOrdered:
        officeView && materialsOrdered(j.materials.map((m) => ({ inRack: m.in_rack, orderStatus: m.order_line?.order?.status ?? null }))),
    };
  });

  const chaseRows = officeView
    ? needsChasing(
        (jobs ?? []).map((j) => ({
          id: j.id,
          jobNumber: j.job_number,
          title: j.title,
          customerName: j.customer?.name ?? "",
          status: j.status,
          // No status history yet, so the last change to the job stands in for "entered Quoted".
          statusSince: j.updated_at,
        })),
        chaseLinks,
        now,
      )
    : [];

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Jobs</h1>
        {can.createJobs(active.role) ? (
          <Link href="/jobs/new" className="btn-primary">
            New job
          </Link>
        ) : null}
      </div>
      <InstallCard />
      <HintBar id="jobs-board">
        Every job by stage. Drag a card to the next column, or use &ldquo;Move to…&rdquo;. Click a card to open it.
      </HintBar>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {officeView ? (
          <a href="/jobs/export" download className="text-sm font-semibold text-accent underline-offset-2 hover:underline">
            Download as spreadsheet (CSV)
          </a>
        ) : null}
        <Link href="/jobs/tv" className="text-sm font-semibold text-accent underline-offset-2 hover:underline">
          TV view for the workshop
        </Link>
      </div>
      {setup ? <GetStarted list={setup} /> : null}
      <NeedsChasing rows={chaseRows} />
      <JobsBoard
        jobs={boardJobs}
        people={Object.entries(people).map(([id, name]) => ({ id, name }))}
        canCreate={can.createJobs(active.role)}
        currency={officeView ? active.shop.currency : null}
      />
    </main>
  );
}

/** Cheap "is there at least one?" counts for the owner's Get started list. Null if any of them fails. */
async function loadSetupCounts(shopId: string) {
  const supabase = await createClient();
  const count = (table: "customers" | "suppliers" | "products" | "approval_links") =>
    supabase.from(table).select("id", { count: "exact", head: true }).eq("shop_id", shopId).limit(1);
  try {
    // Sending a proof is the only thing that makes an approval link.
    const [customers, suppliers, materials, links] = await Promise.all([count("customers"), count("suppliers"), count("products"), count("approval_links")]);
    if (customers.error || suppliers.error || materials.error || links.error) return null;
    return {
      customerCount: customers.count ?? 0,
      supplierCount: suppliers.count ?? 0,
      materialCount: materials.count ?? 0,
      proofsSentCount: links.count ?? 0,
    };
  } catch {
    return null;
  }
}

/** Working, unanswered proof links in the shop, with when each was first opened. */
async function loadChaseLinks(shopId: string, now: Date): Promise<ChaseLink[]> {
  const supabase = await createClient();
  const { data: links } = await supabase
    .from("approval_links")
    .select("created_at, expires_at, revoked, proof:proofs!inner(job_id, revision, status), views:approval_events(created_at)")
    .eq("shop_id", shopId)
    .eq("revoked", false)
    .gt("expires_at", now.toISOString())
    .eq("proof.status", "sent")
    .eq("views.action", "viewed")
    .limit(500);
  return (links ?? []).map((l) => ({
    jobId: l.proof.job_id,
    revision: l.proof.revision,
    createdAt: l.created_at,
    expiresAt: l.expires_at,
    revoked: l.revoked,
    proofStatus: l.proof.status,
    firstViewedAt: l.views.map((v) => v.created_at).sort()[0] ?? null,
  }));
}

/** Installers get a phone list of their own open jobs instead of the board (research gap G10). */
async function InstallerJobsPage({ shopId, userId }: { shopId: string; userId: string }) {
  const supabase = await createClient();
  // The database already limits installers to their assigned jobs; the filter here just says so.
  const { data: jobs } = await supabase
    .from("jobs")
    .select("id, job_number, title, status, due_date, customer:customers(name), site:sites(address)")
    .eq("shop_id", shopId)
    .eq("assigned_to", userId)
    .limit(500);
  const list = installerJobList(
    (jobs ?? []).map((j) => ({
      id: j.id,
      jobNumber: j.job_number,
      title: j.title,
      status: j.status,
      dueDate: j.due_date,
      customerName: j.customer?.name ?? "",
      siteAddress: j.site?.address ?? null,
    })),
  );
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 py-6">
      <h1 className="page-title">My jobs</h1>
      <InstallCard />
      <HintBar id="installer-jobs">
        Jobs assigned to you, soonest first. Tap &ldquo;Open job&rdquo; for the proof, directions and job sheet.
      </HintBar>
      <InstallerJobList jobs={list} />
    </main>
  );
}
