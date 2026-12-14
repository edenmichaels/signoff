"use client";

import { CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { finishInstall, reopenInstall, tickInstallItem } from "./install-checklist-actions";

type Item = { label: string; done: boolean; when: string | null };

export function ChecklistControls({
  jobId,
  items,
  finishedAt,
  blockers,
  canTick,
  canReopen,
}: {
  jobId: string;
  items: Item[];
  finishedAt: string | null;
  blockers: string[];
  canTick: boolean;
  canReopen: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useOptimistic(items, (all, change: { index: number; done: boolean }) =>
    all.map((item, i) => (i === change.index ? { ...item, done: change.done } : item)),
  );
  const locked = finishedAt !== null || !canTick;
  const run = (action: () => Promise<{ ok: boolean; message?: string }>) =>
    start(async () => {
      setError(null);
      const r = await action();
      if (!r.ok) setError(r.message ?? "Something went wrong. Try again.");
      router.refresh();
    });

  return (
    <div className="card flex flex-col gap-3">
      {finishedAt ? (
        <p role="status" className="flex items-center gap-2 font-semibold text-green-800 dark:text-green-300">
          <CheckCircle2 aria-hidden size={22} />
          Install finished {finishedAt}.
        </p>
      ) : null}
      <ul className="flex flex-col gap-1">
        {shown.map((item, index) => (
          <li key={item.label}>
            <label className="flex min-h-12 items-center gap-3 rounded-lg px-1">
              <input
                type="checkbox"
                className="size-6 shrink-0 accent-accent"
                checked={item.done}
                disabled={locked}
                onChange={(e) => {
                  const done = e.target.checked;
                  start(async () => {
                    setShown({ index, done });
                    setError(null);
                    const r = await tickInstallItem(jobId, index, done);
                    if (!r.ok) setError(r.message);
                    router.refresh();
                  });
                }}
              />
              <span className={item.done ? "text-muted line-through" : "text-lg"}>{item.label}</span>
              {item.done && item.when ? <span className="ml-auto text-sm text-muted">{item.when}</span> : null}
            </label>
          </li>
        ))}
      </ul>
      {!finishedAt && canTick ? (
        <>
          {blockers.length ? (
            <ul className="text-sm text-muted">
              {blockers.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          ) : null}
          <button
            type="button"
            className="btn-primary min-h-14 text-lg"
            disabled={pending || blockers.length > 0}
            onClick={() => run(() => finishInstall(jobId))}
          >
            Finish install
          </button>
        </>
      ) : null}
      {finishedAt && canReopen ? (
        <button
          type="button"
          className="btn-secondary self-start"
          disabled={pending}
          onClick={() => {
            if (window.confirm("Open this install again so the checklist can be changed?")) run(() => reopenInstall(jobId));
          }}
        >
          Open the install again
        </button>
      ) : null}
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
