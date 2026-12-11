import type { Metadata } from "next";
import Link from "next/link";
import { HintBar } from "@/components/help";
import { requireShop } from "@/lib/data/session";
import { todayInBrisbane } from "@/lib/jobs/due";
import {
  addDays,
  addMonths,
  monthFromParam,
  monthGrid,
  monthLabel,
  weekDays,
  weekLabel,
  weekStartFromParam,
} from "@/lib/installs/calendar";
import { initialsFrom } from "@/lib/proofs/title-block";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { InstallsCalendar, type CalendarJob } from "./installs-calendar";

export const metadata: Metadata = { title: "Installs" };

/** Jobs ready to book onto a day (owner/office): approved or being made, with no install day yet. */
const READY_TO_BOOK = ["approved", "in_production"] as const;

export default async function InstallsPage({ searchParams }: PageProps<"/installs">) {
  const params = await searchParams;
  const { id: userId, active } = await requireShop();
  const canBook = can.createJobs(active.role);
  const isInstaller = active.role === "installer";
  const today = todayInBrisbane();
  const view = params.view === "month" ? "month" : "week";

  const weekStart = weekStartFromParam(params.week);
  const month = monthFromParam(params.month);
  const weeks = view === "month" ? monthGrid(month) : [weekDays(weekStart).map((date) => ({ date, inMonth: true }))];
  const from = weeks[0][0].date;
  const to = weeks[weeks.length - 1][6].date;

  const supabase = await createClient();
  const jobColumns = "id, job_number, title, install_date, assigned_to, customer:customers(name)";
  // The database already limits installers to their assigned jobs.
  const [{ data: booked }, { data: ready }, { data: members }] = await Promise.all([
    supabase
      .from("jobs")
      .select(jobColumns)
      .eq("shop_id", active.shop.id)
      .neq("status", "cancelled")
      .gte("install_date", from)
      .lte("install_date", to)
      .order("install_date")
      .order("job_number")
      .limit(500),
    canBook
      ? supabase
          .from("jobs")
          .select(jobColumns)
          .eq("shop_id", active.shop.id)
          .in("status", READY_TO_BOOK)
          .is("install_date", null)
          .order("job_number")
          .limit(200)
      : Promise.resolve({ data: [] }),
    supabase.from("shop_members").select("user_id, email").eq("shop_id", active.shop.id),
  ]);

  const emails = new Map((members ?? []).map((m) => [m.user_id, m.email ?? ""]));
  const jobs: CalendarJob[] = [...(booked ?? []), ...(ready ?? [])].map((j) => {
    const email = j.assigned_to ? emails.get(j.assigned_to) || null : null;
    return {
      id: j.id,
      jobNumber: j.job_number,
      title: j.title,
      customerName: j.customer?.name ?? "",
      installDate: j.install_date,
      installer: j.assigned_to ? (email ?? "Team member") : null,
      initials: j.assigned_to ? (email && initialsFrom(email)) || "?" : null,
      mine: isInstaller && j.assigned_to === userId,
    };
  });

  const link = (query: string) => `/installs?${query}`;
  const nav =
    view === "month"
      ? {
          title: monthLabel(month),
          prev: link(`view=month&month=${addMonths(month, -1)}`),
          next: link(`view=month&month=${addMonths(month, 1)}`),
          current: link(`view=month&month=${today.slice(0, 7)}`),
          prevLabel: "Previous month",
          nextLabel: "Next month",
          currentLabel: "This month",
          isCurrent: month === today.slice(0, 7),
        }
      : {
          title: weekLabel(weekStart),
          prev: link(`week=${addDays(weekStart, -7)}`),
          next: link(`week=${addDays(weekStart, 7)}`),
          current: "/installs",
          prevLabel: "Previous week",
          nextLabel: "Next week",
          currentLabel: "This week",
          isCurrent: weekStart === weekStartFromParam(undefined),
        };
  // Switching view keeps roughly the same dates in front of you.
  const weekHref = view === "month" ? link(`week=${month === today.slice(0, 7) ? today : `${month}-01`}`) : link(`week=${weekStart}`);
  const monthHref = link(`view=month&month=${view === "month" ? month : weekStart.slice(0, 7)}`);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Installs</h1>
        <nav aria-label="Calendar view" className="flex gap-1 rounded-lg border border-line bg-surface p-1">
          {(
            [
              ["week", "Week", weekHref],
              ["month", "Month", monthHref],
            ] as const
          ).map(([key, label, href]) => (
            <Link
              key={key}
              href={href}
              aria-current={view === key ? "page" : undefined}
              className={`inline-flex min-h-10 items-center rounded-md px-4 font-semibold ${
                view === key ? "bg-ink text-paper" : "hover:bg-stone-100 dark:hover:bg-stone-700"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
      <HintBar id="installs">
        {canBook
          ? "Install days for every job. Drag a job onto a day, or press “Move” on it and pick the day. Letters on each job are the installer’s initials."
          : isInstaller
            ? "Your install days. Tap a job for the proof, directions and job sheet."
            : "Install days for every job, booked by the office. Letters on each job are the installer’s initials."}
      </HintBar>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-xl font-bold" aria-live="polite">
          {nav.title}
        </h2>
        <div className="flex flex-wrap gap-2">
          <Link href={nav.prev} className="btn-secondary">
            <span aria-hidden="true">←&nbsp;</span>
            {nav.prevLabel}
          </Link>
          {nav.isCurrent ? null : (
            <Link href={nav.current} className="btn-secondary">
              {nav.currentLabel}
            </Link>
          )}
          <Link href={nav.next} className="btn-secondary">
            {nav.nextLabel}
            <span aria-hidden="true">&nbsp;→</span>
          </Link>
        </div>
      </div>
      <InstallsCalendar view={view} weeks={weeks} today={today} jobs={jobs} canBook={canBook} />
    </main>
  );
}
