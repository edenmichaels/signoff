"use client";

import { useState, useTransition } from "react";
import { buildApprovalRecordPdf, type ApprovalRecordInput } from "@/lib/approval/record-pdf";
import { downloadBlob } from "@/lib/proofs/browser";

export function ApprovalRecordButton({ input }: { input: Omit<ApprovalRecordInput, "madeAt"> }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        className="btn-secondary self-start"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            try {
              const pdf = await buildApprovalRecordPdf({ ...input, madeAt: new Date().toISOString() });
              downloadBlob(pdf, `Approval record ${input.job.number}.pdf`);
            } catch {
              setError("The approval record couldn't be made. Reload the page and try again.");
            }
          })
        }
      >
        {pending ? "Making PDF…" : "Download approval record"}
      </button>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
