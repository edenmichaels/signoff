"use client";

import Link from "next/link";
import { useEffect, useOptimistic, useState, useTransition, type DragEvent } from "react";
import { dayLabel, longDayLabel, type GridDay } from "@/lib/installs/calendar";
import { bookInstall } from "../jobs/[id]/install-actions";

export type CalendarJob = {
  id: string;
  jobNumber: string;
  title: string;
  customerName: string;
  installDate: string | null;
  /** The assigned person's email, "Team member" if unknown, or null when nobody is assigned. */
  installer: string | null;
  initials: string | null;
  /** The signed-in installer's own job. */
  mine: boolean;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * The install calendar (N6): a week list or a month grid. Owner/office drag a job onto a day, or press
 * "Move" on a job and then "Book here" on a day (works by keyboard and tap too).
 */
export function InstallsCalendar({
  view,
  weeks,
  today,
  jobs,
  canBook,
}: {
  view: "week" | "month";
  weeks: GridDay[][];
  today: string;
  jobs: CalendarJob[];
  canBook: boolean;
}) {
  const [optimisticJobs, applyBooking] = useOptimistic(jobs, (state, b: { id: string; date: string | null }) =>
    state.map((j) => (j.id === b.id ? { ...j, installDate: b.date } : j)),
  );
  const [, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const pickedJob = picked ? optimisticJobs.find((j) => j.id === picked) : undefined;

  useEffect(() => {
    if (!picked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPicked(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [picked]);

  function book(job: CalendarJob, date: string | null) {
    setPicked(null);
    setDragging(null);
    if (job.installDate === date) return;
    setMessage(null);
    startTransition(async () => {
      applyBooking({ id: job.id, date });
      const result = await bookInstall(job.id, date ?? "");
      if (!result.ok) setMessage(`${job.jobNumber}: ${result.message}`);
    });
  }

  function onDrop(e: DragEvent<HTMLElement>, date: string | null) {
    e.preventDefault();
    const job = optimisticJobs.find((j) => j.id === e.dataTransfer.getData("text/plain"));
    if (job) book(job, date);
    else setDragging(null);
  }

  const dropProps = (date: string | null) =>
    canBook
      ? {
          onDragOver: (e: DragEvent<HTMLElement>) => {
            if (dragging) e.preventDefault();
          },
          onDrop: (e: DragEvent<HTMLElement>) => onDrop(e, date),
        }
      : {};

  const chip = (job: CalendarJob, compact: boolean) => (
    <JobChip
      key={job.id}
      job={job}
      compact={compact}
      canBook={canBook}
      picked={picked === job.id}
      onPick={() => setPicked(picked === job.id ? null : job.id)}
      onDragStart={() => {
        setPicked(null);
        setDragging(job.id);
      }}
      onDragEnd={() => setDragging(null)}
    />
  );

  const bookHere = (date: string) =>
    pickedJob && pickedJob.installDate !== date ? (
      <button
        type="button"
        onClick={() => book(pickedJob, date)}
        aria-label={`Book ${pickedJob.jobNumber} on ${longDayLabel(date)}`}
        className="min-h-11 rounded-lg border-2 border-dashed border-accent bg-surface px-2 text-sm font-semibold text-accent-dark hover:bg-orange-50 dark:hover:bg-orange-950"
      >
        Book here
      </button>
    ) : null;

  const dayClass = (date: string, inMonth: boolean) =>
    `flex flex-col gap-1.5 rounded-xl border p-2 ${dragging ? "border-dashed border-accent" : "border-line"} ${
      inMonth ? "bg-surface" : "bg-stone-100 dark:bg-stone-950"
    } ${date === today ? "ring-2 ring-ink" : ""}`;

  const onDay = (date: string) => optimisticJobs.filter((j) => j.installDate === date);
  const unbooked = optimisticJobs.filter((j) => j.installDate === null);

  return (
    <div className="flex flex-col gap-4">
      {message ? (
        <p role="alert" className="rounded-lg border border-danger bg-surface px-3 py-2 font-semibold text-danger">
          {message}
        </p>
      ) : null}

      {pickedJob ? (
        <div
          role="status"
          className="sticky top-2 z-10 flex flex-wrap items-center gap-2 rounded-xl border-2 border-accent bg-surface px-3 py-2 shadow-sm"
        >
          <p className="flex-1 font-semibold">
            Pick a day for {pickedJob.jobNumber} {pickedJob.title}: press &ldquo;Book here&rdquo; on the day.
          </p>
          {pickedJob.installDate ? (
            <button type="button" className="btn-secondary" onClick={() => book(pickedJob, null)}>
              Take off the calendar
            </button>
          ) : null}
          <button type="button" className="btn-secondary" onClick={() => setPicked(null)}>
            Cancel
          </button>
        </div>
      ) : null}

      {view === "week" ? (
        <ol className="flex flex-col gap-2" aria-label="Installs this week">
          {weeks[0].map(({ date }) => {
            const list = onDay(date);
            return (
              <li key={date} className={`${dayClass(date, true)} sm:flex-row sm:items-start sm:gap-3`} {...dropProps(date)}>
                <h3 className="font-heading font-bold sm:w-32 sm:shrink-0 sm:pt-2">
                  {dayLabel(date)}
                  {date === today ? <span className="ml-1.5 text-sm font-semibold">(today)</span> : null}
                </h3>
                <div className="flex flex-1 flex-wrap items-start gap-2">
                  {list.length === 0 && !pickedJob ? <p className="py-2 text-sm text-muted">No installs</p> : null}
                  {list.map((j) => chip(j, false))}
                  {bookHere(date)}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="overflow-x-auto pb-2">
          <table className="w-full min-w-[48rem] table-fixed border-separate border-spacing-1">
            <caption className="sr-only">Installs by day</caption>
            <thead>
              <tr>
                {WEEKDAYS.map((d) => (
                  <th key={d} scope="col" className="text-left text-sm font-semibold text-muted">
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((week) => (
                <tr key={week[0].date}>
                  {week.map(({ date, inMonth }) => {
                    const list = onDay(date);
                    return (
                      <td key={date} className="h-28 align-top">
                        <div className={`${dayClass(date, inMonth)} h-full`} {...dropProps(date)}>
                          <span className={`text-sm font-semibold ${inMonth ? "" : "text-muted"}`}>
                            <span aria-hidden="true">{Number(date.slice(8))}</span>
                            <span className="sr-only">{longDayLabel(date)}</span>
                            {date === today ? <span className="ml-1">(today)</span> : null}
                          </span>
                          {list.map((j) => chip(j, true))}
                          {bookHere(date)}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {canBook ? (
        <section
          aria-labelledby="unbooked-h"
          className={`flex flex-col gap-2 rounded-xl border p-3 ${dragging ? "border-dashed border-accent" : "border-line"} bg-stone-100 dark:bg-stone-950`}
          {...dropProps(null)}
        >
          <h2 id="unbooked-h" className="font-heading text-lg font-bold">
            Ready to book ({unbooked.length})
          </h2>
          <p className="text-sm text-muted">
            Approved and in-production jobs with no install day. Drag one here to take it off the calendar.
          </p>
          {unbooked.length === 0 ? <p className="text-sm text-muted">Nothing waiting for an install day.</p> : null}
          <div className="flex flex-wrap gap-2">{unbooked.map((j) => chip(j, false))}</div>
        </section>
      ) : null}
    </div>
  );
}

function JobChip({
  job,
  compact,
  canBook,
  picked,
  onPick,
  onDragStart,
  onDragEnd,
}: {
  job: CalendarJob;
  compact: boolean;
  canBook: boolean;
  picked: boolean;
  onPick: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  const who = job.installer ? `Installer: ${job.installer}` : "No installer yet";
  return (
    <article
      draggable={canBook}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", job.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      aria-label={`${job.jobNumber} ${job.title}`}
      className={`flex min-w-0 flex-col gap-1 rounded-lg bg-surface p-2 ${compact ? "w-full" : "w-full sm:w-64"} ${
        job.mine || picked ? "border-2 border-ink" : "border border-line"
      } ${picked ? "outline-3 outline-offset-1 outline-accent" : ""} ${canBook ? "cursor-grab active:cursor-grabbing" : ""}`}
    >
      <div className="flex items-start justify-between gap-1.5">
        <Link href={`/jobs/${job.id}`} className="flex min-w-0 flex-col hover:underline">
          <span className="text-sm font-semibold text-accent-dark">{job.jobNumber}</span>
          <span className={`font-semibold ${compact ? "truncate text-sm" : ""}`}>{job.title}</span>
          {compact ? null : <span className="text-sm text-muted">{job.customerName}</span>}
        </Link>
        {job.initials ? (
          <span title={who} className="shrink-0 rounded-full bg-stone-200 px-1.5 py-0.5 text-xs font-bold text-ink dark:bg-stone-700">
            <span aria-hidden="true">{job.initials}</span>
            <span className="sr-only">{who}</span>
          </span>
        ) : (
          <span className="shrink-0 text-xs text-muted">No installer</span>
        )}
      </div>
      {job.mine ? <span className="self-start rounded-full bg-ink px-2 text-xs font-bold text-paper">Yours</span> : null}
      {canBook ? (
        <button
          type="button"
          onClick={onPick}
          aria-pressed={picked}
          aria-label={picked ? `Cancel moving ${job.jobNumber}` : `${job.installDate ? "Move" : "Book"} ${job.jobNumber} to a day`}
          className="min-h-9 self-start rounded-md border border-line px-2 text-sm font-semibold hover:bg-stone-100 dark:hover:bg-stone-700"
        >
          {picked ? "Cancel" : job.installDate ? "Move" : "Book"}
        </button>
      ) : null}
    </article>
  );
}
