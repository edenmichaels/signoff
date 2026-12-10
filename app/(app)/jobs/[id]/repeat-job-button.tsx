"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { HelpTip } from "@/components/help";
import { repeatJob } from "../actions";

/** Owner/office: makes a new Enquiry from this job and opens it. */
export function RepeatJobButton({ jobId }: { jobId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  return (
    <div className="flex flex-col gap-1">
      <span className="inline-flex items-center gap-1.5">
        <button
          type="button"
          className="btn-secondary"
          disabled={pending}
          onClick={() => {
            if (!window.confirm("Make a new job with the same customer, site and quote lines?")) return;
            startTransition(async () => {
              setError(null);
              const result = await repeatJob(jobId);
              if (!result.ok) return setError(result.message);
              if (result.warning) window.alert(result.warning);
              router.push(`/jobs/${result.jobId}`);
            });
          }}
        >
          {pending ? "Making job…" : "Repeat this job"}
        </button>
        <HelpTip label="Repeat this job">
          Starts a new Enquiry with its own job number. The quote uses today&apos;s rates from Settings. No due date, proofs or deposit are copied.
        </HelpTip>
      </span>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
