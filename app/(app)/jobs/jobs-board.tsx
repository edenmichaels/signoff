"use client";

import Link from "next/link";
import { useMemo, useOptimistic, useState, useTransition, type DragEvent } from "react";
import { HelpTip } from "@/components/help";
import { DUE_FLAG_CLASSES, DUE_FLAG_LABELS, dueFlag, todayInBrisbane } from "@/lib/jobs/due";
import { moveRefusedHelp } from "@/lib/jobs/next-step";
import {
  JOB_STATUSES,
  JOB_STATUS_LABELS,
  allowedNextStatuses,
  canMoveJob,
  type JobStatus,
} from "@/lib/jobs/status";
import { JOB_STATUS_DOT } from "@/lib/jobs/status-style";
import { moveJob } from "./actions";

/** What each column means and how a job moves on. Shown by the "?" on each column header. */
const COLUMN_HELP: Record<JobStatus, string> = {
  enquiry: "The customer has asked; no quote sent yet. Add a quote on the job, then move it to Quoted.",
  quoted: "Quote sent, waiting for the customer to say yes. Then start a proof and move it to Proofing.",
  proofing: "Drawing the proof and waiting for the customer to approve it online.",
  approved: "Customer approved the proof online. To get here, send the proof from the job page and wait for their yes.",
  in_production: "Being made in the workshop: printing, cutting, fabricating. Move to Installed once it's up.",
  installed: "The sign is up on site. Send the invoice, then move it to Invoiced.",
  invoiced: "Invoice sent. The job is finished.",
  cancelled: "The job is off. Move it back to Enquiry to reopen it.",
};

export type BoardJob = {
  id: string;
  jobNumber: string;
  title: string;
  status: JobStatus;
  dueDate: string | null;
  customerName: string;
  assignedTo: string | null;
  assignedName: string | null;
  /** Quote total incl. tax, ready to show. Null when there's no quote or the viewer can't see prices. */
  quoteTotal: string | null;
  /** Approved or in production with no deposit recorded (owner/office only). */
  waitingForDeposit: boolean;
};

export function JobsBoard({
  jobs,
  people,
  canCreate,
}: {
  jobs: BoardJob[];
  people: { id: string; name: string }[];
  canCreate: boolean;
}) {
  const [optimisticJobs, applyMove] = useOptimistic(
    jobs,
    (state, move: { id: string; status: JobStatus }) =>
      state.map((j) => (j.id === move.id ? { ...j, status: move.status } : j)),
  );
  const [, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [person, setPerson] = useState("");
  const [showCancelled, setShowCancelled] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [today] = useState(() => todayInBrisbane());

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return optimisticJobs.filter((j) => {
      if (person && j.assignedTo !== person) return false;
      if (!q) return true;
      return [j.jobNumber, j.title, j.customerName].some((v) => v.toLowerCase().includes(q));
    });
  }, [optimisticJobs, search, person]);

  const columns = JOB_STATUSES.filter((s) => showCancelled || s !== "cancelled");

  function move(job: BoardJob, to: JobStatus) {
    // Approved proofs arrive in Phase 2/3; the server makes the final call.
    const check = canMoveJob(job.status, to, { hasApprovedProof: true });
    if (!check.ok) {
      setMessage(withFix(check.reason, moveRefusedHelp(job.status, to, check.reason)));
      return;
    }
    setMessage(null);
    startTransition(async () => {
      applyMove({ id: job.id, status: to });
      const result = await moveJob(job.id, to);
      if (!result.ok) setMessage(`${job.jobNumber}: ${withFix(result.message, moveRefusedHelp(job.status, to, result.message))}`);
    });
  }

  function onDrop(e: DragEvent<HTMLElement>, to: JobStatus) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    const job = optimisticJobs.find((j) => j.id === id);
    setDragging(null);
    if (job && job.status !== to) move(job, to);
  }

  if (jobs.length === 0) {
    return (
      <div className="card text-center">
        <p className="font-semibold">No jobs yet.</p>
        <p className="text-muted">
          {canCreate
            ? "Add a customer, then press \"New job\". Each job tracks its quote, proof and approval."
            : "Jobs will show here once the office adds them."}
        </p>
        {canCreate ? (
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Link href="/customers/new" className="btn-secondary">
              New customer
            </Link>
            <Link href="/jobs/new" className="btn-primary">
              New job
            </Link>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-60 flex-1 flex-col gap-1">
          <label htmlFor="board-search" className="text-sm font-semibold">
            Search jobs
          </label>
          <input
            id="board-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Job number, title or customer"
            className="field"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="board-person" className="text-sm font-semibold">
            Show jobs for
          </label>
          <select id="board-person" value={person} onChange={(e) => setPerson(e.target.value)} className="field">
            <option value="">Anyone</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <label className="flex min-h-11 items-center gap-2 font-semibold">
          <input
            type="checkbox"
            checked={showCancelled}
            onChange={(e) => setShowCancelled(e.target.checked)}
            className="size-5 accent-accent"
          />
          Show cancelled
        </label>
      </div>

      {message ? (
        <p role="alert" className="rounded-lg border border-danger bg-white px-3 py-2 font-semibold text-danger">
          {message}
        </p>
      ) : null}

      {visible.length === 0 ? (
        <p role="status" className="flex flex-wrap items-center gap-2 text-muted">
          No jobs match.
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setPerson("");
            }}
            className="font-semibold text-accent underline"
          >
            Clear the search
          </button>
        </p>
      ) : null}

      <div className="flex gap-3 overflow-x-auto pb-4" aria-label="Jobs board">
        {columns.map((status) => {
          const inColumn = visible.filter((j) => j.status === status);
          const draggedJob = dragging ? optimisticJobs.find((j) => j.id === dragging) : null;
          const canDropHere =
            draggedJob && draggedJob.status !== status && allowedNextStatuses(draggedJob.status).includes(status);
          return (
            <section
              key={status}
              aria-labelledby={`col-${status}`}
              data-status={status}
              onDragOver={(e) => {
                if (canDropHere) e.preventDefault();
              }}
              onDrop={(e) => onDrop(e, status)}
              className={`flex w-72 shrink-0 flex-col gap-2 rounded-xl border p-2 ${
                canDropHere ? "border-accent bg-orange-50" : "border-line bg-stone-100"
              }`}
            >
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-1.5">
                  <span aria-hidden="true" className={`size-3 shrink-0 rounded-full ${JOB_STATUS_DOT[status]}`} />
                  <h2 id={`col-${status}`} className="font-heading font-bold">
                    {JOB_STATUS_LABELS[status]}
                  </h2>
                  <HelpTip label={JOB_STATUS_LABELS[status]}>{COLUMN_HELP[status]}</HelpTip>
                </div>
                <span className="rounded-full bg-white px-2 text-sm text-muted" aria-label={`${inColumn.length} jobs`}>
                  {inColumn.length}
                </span>
              </div>
              {inColumn.length === 0 ? <p className="px-1 text-sm text-muted">Nothing here</p> : null}
              {inColumn.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  today={today}
                  onMove={(to) => move(job, to)}
                  onDragStart={() => setDragging(job.id)}
                  onDragEnd={() => setDragging(null)}
                />
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function withFix(reason: string, fix: string) {
  return fix ? `${reason} ${fix}` : reason;
}

function JobCard({
  job,
  today,
  onMove,
  onDragStart,
  onDragEnd,
}: {
  job: BoardJob;
  today: string;
  onMove: (to: JobStatus) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  const next = allowedNextStatuses(job.status);
  const due = dueFlag(job.dueDate, job.status, today);
  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", job.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className="flex cursor-grab flex-col gap-2 rounded-lg border border-line bg-white p-3 active:cursor-grabbing"
      aria-label={`${job.jobNumber} ${job.title}`}
    >
      <Link href={`/jobs/${job.id}`} className="flex flex-col hover:underline">
        <span className="text-sm font-semibold text-accent">{job.jobNumber}</span>
        <span className="font-semibold">{job.title}</span>
        <span className="text-sm text-muted">{job.customerName}</span>
      </Link>
      {job.quoteTotal ? <p className="text-sm font-semibold">Quote {job.quoteTotal}</p> : null}
      {job.waitingForDeposit ? (
        <p className="self-start rounded-full bg-amber-100 px-2 py-0.5 text-sm font-semibold text-amber-900">Waiting for deposit</p>
      ) : null}
      {due ? <p className={`self-start ${DUE_FLAG_CLASSES[due]}`}>{DUE_FLAG_LABELS[due]}</p> : null}
      {job.dueDate || job.assignedName ? (
        <p className="text-sm text-muted">
          {job.dueDate ? `Due ${job.dueDate}` : ""}
          {job.dueDate && job.assignedName ? " · " : ""}
          {job.assignedName ?? ""}
        </p>
      ) : null}
      <label className="sr-only" htmlFor={`move-${job.id}`}>
        Move {job.jobNumber} to
      </label>
      <select
        id={`move-${job.id}`}
        value=""
        onChange={(e) => {
          if (e.target.value) onMove(e.target.value as JobStatus);
        }}
        className="field text-sm"
      >
        <option value="">Move to…</option>
        {next.map((s) => (
          <option key={s} value={s}>
            {JOB_STATUS_LABELS[s]}
          </option>
        ))}
      </select>
    </article>
  );
}
