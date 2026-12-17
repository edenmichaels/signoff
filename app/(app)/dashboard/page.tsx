import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { BadgeCheck, CalendarDays, FileText, Hourglass, TriangleAlert, Wallet, type LucideIcon } from "lucide-react";
import { HelpTip, HintBar } from "@/components/help";
import { formatMoney } from "@/lib/calc/money";
import { dashboardFigures, monthChange, monthName } from "@/lib/dashboard/figures";
import { requireShop } from "@/lib/data/session";
import { checklist } from "@/lib/onboarding/checklist";
import { loadSetupCounts } from "@/lib/onboarding/load";
import { loadQuoteTotals } from "@/lib/quotes/load";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { GetStarted } from "./get-started";
import { ReadyToInvoice } from "./ready-to-invoice";

export const metadata: Metadata = { title: "Dashboard" };

const shortDate = new Intl.DateTimeFormat("en-AU", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
function showDate(date: string): string {
  return shortDate.format(new Date(`${date}T00:00:00Z`));
}

export default async function DashboardPage() {
  const { active } = await requireShop();
  if (!can.manageQuotes(active.role)) redirect("/jobs");
  const supabase = await createClient();
  const shopId = active.shop.id;
  const [jobs, proofs, approvals, quotes, setupCounts] = await Promise.all([
    supabase.from("jobs").select("id, status, due_date, install_date").eq("shop_id", shopId).order("created_at", { ascending: false }).limit(5000),
    supabase.from("proofs").select("job_id").eq("shop_id", shopId).eq("status", "sent").limit(5000),
    supabase.from("approval_events").select("created_at, proof:proofs!inner(job_id)").eq("shop_id", shopId).eq("action", "approved").limit(5000),
    loadQuoteTotals(supabase, active.shop),
    active.role === "owner" ? loadSetupCounts(shopId) : Promise.resolve(null),
  ]);

  if (jobs.error || proofs.error || approvals.error) {
    return (
      <main className="page">
        <h1 className="page-title">Dashboard</h1>
        <p role="alert" className="card">
          The dashboard couldn&rsquo;t load just now. Refresh the page to try again, or open the <Link href="/jobs" className="font-semibold underline">Jobs board</Link>.
        </p>
      </main>
    );
  }

  const f = dashboardFigures({
    jobs: jobs.data.map((j) => ({ id: j.id, status: j.status, dueDate: j.due_date, installDate: j.install_date })),
    quotes,
    sentProofJobIds: proofs.data.map((p) => p.job_id),
    approvals: approvals.data.map((a) => ({ jobId: a.proof.job_id, at: a.created_at })),
    now: new Date(),
  });
  // Owners only. If any count couldn't be loaded the list is left out and the dashboard still shows.
  const setup = setupCounts
    ? checklist({
        address: active.shop.address,
        labourRateMinor: active.shop.labour_rate_minor,
        markupPct: active.shop.markup_pct,
        logoPath: active.shop.logo_path,
        ...setupCounts,
        jobCount: jobs.data.length,
        newestJobId: jobs.data[0]?.id ?? null,
      })
    : null;
  const money = (minor: number) => formatMoney(minor, active.shop.currency);
  const jobsWord = (n: number) => (n === 1 ? "1 job" : `${n} jobs`);

  return (
    <main className="page">
      <h1 className="page-title">Dashboard</h1>
      <HintBar id="dashboard">The shop at a glance. Each box links to where you can act on it.</HintBar>
      {setup ? <GetStarted list={setup} /> : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Tile
          icon={Wallet}
          label="Work in progress"
          tip="Quote totals (incl. GST, at today's material prices) for every job not yet installed, invoiced or cancelled."
          value={money(f.workInProgressMinor)}
          detail={`${jobsWord(f.workInProgressJobs)} with a quote${f.workInProgressUnpriced ? `, ${f.workInProgressUnpriced} not fully priced` : ""}`}
          href="/jobs"
          action="Open the Jobs board"
        />
        <Tile icon={FileText} label="Quotes waiting on the customer" value={String(f.quotesWaiting)} detail="Jobs in the Quoted column" href="/jobs#col-quoted" action="See quoted jobs" />
        <Tile icon={Hourglass} label="Proofs waiting on the customer" value={String(f.proofsWaiting)} detail="Sent, not answered yet" href="/jobs#col-proofing" action="See jobs in proofing" />
        <Tile
          icon={CalendarDays}
          label="Installs this week"
          tip="Jobs with an install day booked this week that aren't installed yet."
          value={String(f.installsThisWeek)}
          detail={`Booked ${showDate(f.week.start)} to ${showDate(f.week.end)}`}
          href="/installs"
          action="Open the Installs calendar"
        />
        <Tile icon={TriangleAlert} label="Overdue jobs" value={String(f.overdue)} detail="Due date has passed, not installed" href="/jobs" action="Find them on the board" />
        <Tile
          icon={BadgeCheck}
          label={`Approved in ${monthName(f.thisMonth.month)}`}
          tipLabel="the approved total"
          tip="Quote totals for jobs whose customer approved a proof online this month (Brisbane time). Each job counts once, in the month of its first approval. Cancelled jobs are left out."
          value={money(f.thisMonth.approvedMinor)}
          detail={`${jobsWord(f.thisMonth.jobs)}. ${monthName(f.lastMonth.month)}: ${money(f.lastMonth.approvedMinor)}. ${monthChange(f.thisMonth.approvedMinor, f.lastMonth.approvedMinor, money)}.`}
          href="/jobs#col-approved"
          action="See approved jobs"
        />
      </div>
      <ReadyToInvoice shop={active.shop} totals={quotes} />
    </main>
  );
}

function Tile({ icon: Icon, label, tip, tipLabel, value, detail, href, action }: { icon: LucideIcon; label: string; tip?: ReactNode; tipLabel?: string; value: string; detail: string; href: string; action: string }) {
  return (
    <section className="card flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Icon aria-hidden="true" size={20} className="shrink-0 text-muted" />
        <h2 className="card-title">{label}</h2>
        {tip ? <HelpTip label={tipLabel ?? label.toLowerCase()}>{tip}</HelpTip> : null}
      </div>
      <p className="num font-heading text-4xl font-bold">{value}</p>
      <p className="text-sm text-muted">{detail}</p>
      <Link href={href} className="mt-auto self-start py-2 font-semibold text-ink underline underline-offset-2 hover:text-accent">
        {action} <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
