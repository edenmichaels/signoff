"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { markDepositPaid, undoDepositPaid, type DepositResult } from "./deposit-actions";

/** "Deposit due" with a button to record it, or "Deposit paid" with Undo. Amounts and date come ready to show. */
export function DepositControls({ jobId, due, paid }: { jobId: string; due: string; paid: { amount: string; on: string } | null }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const run = (action: (id: string) => Promise<DepositResult>) =>
    startTransition(async () => {
      setError(null);
      const result = await action(jobId);
      if (result.ok) router.refresh();
      else setError(result.message);
    });

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        {paid ? (
          <>
            <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-900">
              Deposit paid {paid.amount} on {paid.on}
            </span>
            <button type="button" className="btn-secondary" disabled={pending} onClick={() => run(undoDepositPaid)}>
              Undo
            </button>
          </>
        ) : (
          <>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900">Deposit due: {due}</span>
            <button type="button" className="btn-secondary" disabled={pending} onClick={() => run(markDepositPaid)}>
              {pending ? "Saving…" : "Mark deposit paid"}
            </button>
          </>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
