"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { moveJob } from "../jobs/actions";

export function MarkInvoicedButton({ jobId, label }: { jobId: string; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        className="btn-secondary"
        aria-label={`Mark ${label} invoiced`}
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await moveJob(jobId, "invoiced");
            if (!r.ok) return setError(r.message);
            router.refresh();
          })
        }
      >
        {pending ? "Saving…" : "Mark invoiced"}
      </button>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
