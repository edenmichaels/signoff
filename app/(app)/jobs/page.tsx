import type { Metadata } from "next";
import Link from "next/link";
import { formatMoney } from "@/lib/calc/money";
import { requireShop } from "@/lib/data/session";
import { isWaitingForDeposit } from "@/lib/jobs/deposit-status";
import { installerJobList } from "@/lib/jobs/installer-list";
import { loadQuoteTotals, type JobQuoteTotal } from "@/lib/quotes/load";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { InstallerJobList } from "./installer-job-list";
import { JobsBoard, type BoardJob } from "./jobs-board";

export const metadata: Metadata = { title: "Jobs" };

export default async function JobsPage() {
  const { id: userId, active } = await requireShop();
  const supabase = await createClient();
  if (active.role === "installer") return <InstallerJobsPage shopId={active.shop.id} userId={userId} />;
  const [{ data: jobs }, { data: members }, quoteTotals] = await Promise.all([
    supabase
      .from("jobs")
      .select("id, job_number, title, status, due_date, assigned_to, deposit_paid_at, customer:customers(name)")
      .eq("shop_id", active.shop.id)
      .order("created_at", { ascending: false })
      .limit(500),
    supabase.from("shop_members").select("user_id, email").eq("shop_id", active.shop.id),
    can.manageQuotes(active.role) ? loadQuoteTotals(supabase, active.shop) : Promise.resolve(new Map<string, JobQuoteTotal>()),
  ]);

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
      assignedTo: j.assigned_to,
      assignedName: j.assigned_to ? (people[j.assigned_to] ?? "Team member") : null,
      quoteTotal: quote ? `${formatMoney(quote.totalMinor, active.shop.currency)}${quote.complete ? "" : " (not all priced)"}` : null,
      // quoteTotals is empty for anyone but owner/office, so only they see this.
      waitingForDeposit: isWaitingForDeposit({
        status: j.status,
        quoteTotalMinor: quote?.totalMinor ?? null,
        depositPercent: active.shop.deposit_percent,
        depositPaidAt: j.deposit_paid_at,
      }),
    };
  });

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
      <JobsBoard
        jobs={boardJobs}
        people={Object.entries(people).map(([id, name]) => ({ id, name }))}
        canCreate={can.createJobs(active.role)}
      />
    </main>
  );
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
      <InstallerJobList jobs={list} />
    </main>
  );
}
