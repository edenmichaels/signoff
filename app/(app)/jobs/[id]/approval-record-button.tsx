"use client";

import { useState, useTransition } from "react";
import { buildApprovalRecordPdf, type ApprovalRecordInput, type InstallSignoffRecord } from "@/lib/approval/record-pdf";
import { downloadBlob, fetchBytes } from "@/lib/proofs/browser";

export function ApprovalRecordButton({
  input,
  signoff = null,
}: {
  input: Omit<ApprovalRecordInput, "madeAt" | "signoff">;
  /** The customer's on-site sign-off, with a link to the signature picture. */
  signoff?: (Omit<InstallSignoffRecord, "signature"> & { signatureUrl: string | null }) | null;
}) {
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
              // A signature that won't load shouldn't stop the record: it says so instead.
              const signature = signoff?.signatureUrl ? await fetchBytes(signoff.signatureUrl).catch(() => null) : null;
              const pdf = await buildApprovalRecordPdf({
                ...input,
                madeAt: new Date().toISOString(),
                signoff: signoff ? { name: signoff.name, at: signoff.at, revision: signoff.revision, signature } : null,
              });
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
