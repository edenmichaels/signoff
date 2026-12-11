import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireShop } from "@/lib/data/session";
import { todayInBrisbane } from "@/lib/jobs/due";
import { brisbaneClock, tvBoard, type TvRow } from "@/lib/jobs/tv-board";
import type { JobStatus } from "@/lib/jobs/status";
import { createClient } from "@/lib/supabase/server";
import { AutoRefresh } from "./auto-refresh";

export const metadata: Metadata = { title: "Workshop board" };

type TvJob = { id: string; jobNumber: string; title: string; status: JobStatus; dueDate: string | null; customerName: string; assignedName: string | null };

/** Read-only wall-screen board for the workshop (brainstorm 2.7). Any signed-in member can open it. */
export default async function JobsTvPage() {
  const { active } = await requireShop();
  const supabase = await createClient();
  const [{ data: jobs, error }, { data: members }] = await Promise.all([
    supabase
      .from("jobs")
      .select("id, job_number, title, status, due_date, assigned_to, customer:customers(name)")
      .eq("shop_id", active.shop.id)
      .not("status", "in", "(installed,invoiced,cancelled)")
      .limit(500),
    supabase.from("shop_members").select("user_id, email").eq("shop_id", active.shop.id),
  ]);
  const now = new Date();
  const people = Object.fromEntries((members ?? []).map((m) => [m.user_id, m.email ?? "Team member"]));
  const board = tvBoard<TvJob>(
    (jobs ?? []).map((j) => ({
      id: j.id,
      jobNumber: j.job_number,
      title: j.title,
      status: j.status,
      dueDate: j.due_date,
      customerName: j.customer?.name ?? "",
      assignedName: j.assigned_to ? (people[j.assigned_to] ?? "Team member") : null,
    })),
    todayInBrisbane(now),
  );

  return (
    <main className="theme-light flex flex-1 flex-col gap-6 bg-ink px-6 py-6 text-paper">
      <AutoRefresh />
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="font-heading text-5xl font-bold">Workshop board</h1>
        <p className="text-2xl text-stone-300">Last updated {brisbaneClock(now)}</p>
        <Link href="/jobs" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-lg font-semibold text-stone-300 underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-paper">
          <ArrowLeft aria-hidden size={20} />
          Exit TV view
        </Link>
      </div>
      {error ? (
        <p role="alert" className="text-3xl">
          Couldn&rsquo;t load the jobs. The board will try again in 2 minutes.
        </p>
      ) : (
        <div className="grid flex-1 gap-8 lg:grid-cols-2">
          <TvColumn title="In production" empty="Nothing in production." rows={board.inProduction} />
          <TvColumn title="Due this week (not installed yet)" empty="Nothing else due this week." rows={board.dueThisWeek} />
        </div>
      )}
    </main>
  );
}

function TvColumn({ title, empty, rows }: { title: string; empty: string; rows: TvRow<TvJob>[] }) {
  return (
    <section aria-label={title} className="flex flex-col gap-4">
      <h2 className="border-b-2 border-stone-600 pb-2 font-heading text-4xl font-bold">
        {title} <span className="text-stone-300">({rows.length})</span>
      </h2>
      {rows.length === 0 ? (
        <p className="text-3xl text-stone-300">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {rows.map((j) => (
            <li key={j.id} className={`rounded-xl border-2 px-5 py-4 ${j.overdue ? "border-red-500 bg-red-950/40" : "border-stone-700 bg-stone-800/60"}`}>
              <p className="text-4xl font-bold leading-tight">
                <span className="tabular-nums">{j.jobNumber}</span> {j.title}
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-3xl">
                <span>{j.customerName || "No customer"}</span>
                {j.overdue ? (
                  <span className="font-bold text-red-300">
                    <span className="rounded-md bg-red-700 px-2 py-0.5 text-white">Overdue</span> {j.dueLabel}
                  </span>
                ) : (
                  <span className="text-stone-200">Due {j.dueLabel}</span>
                )}
                <span className="text-stone-300">{j.assignedName ?? "Not assigned"}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
