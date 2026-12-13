"use client";

import { Banknote, Car, CircleCheck, Package } from "lucide-react";
import Link from "next/link";
import { useId, useMemo, useOptimistic, useRef, useState, useTransition, type DragEvent } from "react";
import { HelpTip } from "@/components/help";
import { EmptyAFrame } from "@/components/illustrations";
import { formatMoney } from "@/lib/calc/money";
import { initials, shortDate } from "@/lib/jobs/board-card";
import { columnTotal, todayCounts, todayLine } from "@/lib/jobs/board-summary";
import { DUE_FLAG_CLASSES, DUE_FLAG_LABELS, dueFlag, todayInBrisbane } from "@/lib/jobs/due";
import { moveRefusedHelp } from "@/lib/jobs/next-step";
import {
  JOB_STATUSES,
  JOB_STATUS_LABELS,
  allowedNextStatuses,
  canMoveJob,
  type JobStatus,
} from "@/lib/jobs/status";
import { JOB_STATUS_DOT, cardEdgeClass } from "@/lib/jobs/status-style";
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
  /** The same total in cents, for the column totals. Null when there's no quote or the viewer can't see prices. */
  quoteTotalMinor: number | null;
  /** False when something on the quote couldn't be priced. */
  quoteComplete: boolean;
  /** Approved or in production with no deposit recorded (owner/office only). */
  waitingForDeposit: boolean;
  /** The customer has approved a proof. */
  proofApproved: boolean;
  /** A proof is out with the customer, unanswered. */
  proofSent: boolean;
  /** Deposit recorded (owner/office only). */
  depositPaid: boolean;
  /** Everything not in the rack is on a sent supplier order (owner/office only). */
  materialsOrdered: boolean;
  /** Make and model for car jobs (or "Car / vehicle"); null for signs. */
  vehicle: string | null;
};

export function JobsBoard({
  jobs,
  people,
  canCreate,
  currency,
}: {
  jobs: BoardJob[];
  people: { id: string; name: string }[];
  canCreate: boolean;
  /** The shop's currency for column money totals; null hides them (only owner/office see prices). */
  currency: string | null;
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
        <EmptyAFrame className="mb-2" />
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
        <p role="alert" className="rounded-lg border border-danger bg-surface px-3 py-2 font-semibold text-danger">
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

      <p className="font-semibold">{todayLine(todayCounts(visible, today))}</p>

      <div className="flex gap-3 overflow-x-auto pb-4" aria-label="Jobs board">
        {columns.map((status) => {
          const inColumn = visible.filter((j) => j.status === status);
          const total = currency ? columnTotal(inColumn) : null;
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
                canDropHere ? "border-accent bg-orange-50 dark:bg-orange-950" : "border-line bg-stone-100 dark:bg-stone-950"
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
                <span className="rounded-full bg-surface px-2 text-sm text-muted" aria-label={`${inColumn.length} jobs`}>
                  {inColumn.length}
                </span>
              </div>
              {currency && total && total.priced > 0 ? (
                <p className="px-1 text-sm font-semibold tabular-nums">
                  Quotes {formatMoney(total.totalMinor, currency)}
                  {total.complete ? "" : " (not all priced)"}
                </p>
              ) : null}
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
  const badges = [
    job.proofApproved ? { key: "proof", Icon: CircleCheck, label: "Proof approved" } : null,
    job.depositPaid ? { key: "deposit", Icon: Banknote, label: "Deposit paid" } : null,
    job.materialsOrdered ? { key: "materials", Icon: Package, label: "Materials ordered" } : null,
  ].filter((b) => b !== null);
  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", job.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={`flex cursor-grab flex-col gap-2 rounded-lg border border-line bg-surface p-3 active:cursor-grabbing ${cardEdgeClass(job.status, due === "overdue")}`}
      aria-label={`${job.jobNumber} ${job.title}`}
    >
      <Link href={`/jobs/${job.id}`} className="flex flex-col gap-0.5 hover:underline">
        <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <span className="font-heading text-sm font-semibold tabular-nums">{job.jobNumber}</span>
          {job.dueDate ? (
            <span className={due ? DUE_FLAG_CLASSES[due] : "text-sm text-muted"}>
              {due ? `${DUE_FLAG_LABELS[due]} · ` : "Due "}
              {shortDate(job.dueDate, today)}
            </span>
          ) : null}
        </span>
        <span className="font-bold">{job.title}</span>
        <span className="text-sm text-muted">{job.customerName}</span>
        {job.vehicle ? (
          <span className="flex items-center gap-1 text-sm text-muted">
            <Car size={14} aria-hidden="true" />
            {job.vehicle}
          </span>
        ) : null}
      </Link>
      {job.quoteTotal ? <p className="text-sm font-semibold tabular-nums">Quote {job.quoteTotal}</p> : null}
      {job.waitingForDeposit ? (
        <p className="self-start rounded-full bg-amber-100 px-2 py-0.5 text-sm font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">Waiting for deposit</p>
      ) : null}
      {badges.length || job.assignedName || next.length ? (
        <div className="flex items-center gap-2">
          <ul className="flex flex-1 flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
            {badges.map(({ key, Icon, label }) => (
              <li key={key} className="flex items-center gap-1">
                <Icon aria-hidden="true" size={18} />
                {label}
              </li>
            ))}
          </ul>
          {job.assignedName ? (
            <span
              title={job.assignedName}
              className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-stone-100 text-xs font-semibold text-ink dark:bg-stone-700"
            >
              <span aria-hidden="true">{initials(job.assignedName)}</span>
              <span className="sr-only">Assigned to {job.assignedName}</span>
            </span>
          ) : null}
          {next.length ? <MoveMenu job={job} next={next} onMove={onMove} /> : null}
        </div>
      ) : null}
      {next.length ? (
        <div className="md:hidden">
          <label className="sr-only" htmlFor={`move-${job.id}`}>
            Move {job.jobNumber} to
          </label>
          <select
            id={`move-${job.id}`}
            value=""
            onChange={(e) => {
              if (e.target.value) onMove(e.target.value as JobStatus);
            }}
            className="field w-full text-sm"
          >
            <option value="">Move to…</option>
            {next.map((s) => (
              <option key={s} value={s}>
                {JOB_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      ) : null}
    </article>
  );
}

/** Desktop only: "Move to…" tucked behind a small ⋯ button, since dragging is the main way to move a card there. */
function MoveMenu({ job, next, onMove }: { job: BoardJob; next: JobStatus[]; onMove: (to: JobStatus) => void }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  function close(focusButton: boolean) {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  }
  return (
    <div
      className="relative hidden md:block"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          close(true);
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Move ${job.jobNumber} to…`}
        title="Move to…"
        onClick={() => setOpen((o) => !o)}
        className="flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-lg font-bold leading-none hover:bg-stone-100 dark:hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span aria-hidden="true">⋯</span>
      </button>
      {open ? (
        <ul id={menuId} className="absolute top-full right-0 z-10 mt-1 flex w-48 flex-col rounded-lg border border-line bg-surface p-1 shadow-lg">
          <li className="px-2 py-1 text-sm text-muted">Move to…</li>
          {next.map((s) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => {
                  close(true);
                  onMove(s);
                }}
                className="w-full rounded-md px-2 py-2 text-left font-semibold hover:bg-stone-100 dark:hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-accent"
              >
                {JOB_STATUS_LABELS[s]}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
