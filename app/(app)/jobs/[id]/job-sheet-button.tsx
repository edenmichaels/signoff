"use client";

import { useState, useTransition } from "react";
import { buildDeliveryDocketPdf, buildJobSheetPdf, type JobSheetInput } from "@/lib/jobs/job-sheet-pdf";
import { downloadBlob, fetchBytes } from "@/lib/proofs/browser";

export function JobSheetButton({ input, imageUrl }: { input: Omit<JobSheetInput, "image" | "madeAt">; imageUrl: string | null }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-secondary self-start"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              try {
                // A preview that won't load shouldn't stop the sheet: it's made without the picture.
                const image = imageUrl ? await fetchBytes(imageUrl).catch(() => null) : null;
                const pdf = await buildJobSheetPdf({ ...input, image, madeAt: new Date().toISOString() });
                downloadBlob(pdf, `Job sheet ${input.job.number}.pdf`);
              } catch {
                setError("The job sheet couldn't be made. Reload the page and try again.");
              }
            })
          }
        >
          {pending ? "Making PDF…" : "Print job sheet"}
        </button>
        <button
          type="button"
          className="btn-secondary self-start"
          disabled={pending}
          title="For the customer to sign when the signs arrive. No prices."
          onClick={() =>
            start(async () => {
              setError(null);
              try {
                const pdf = await buildDeliveryDocketPdf({ ...input, madeAt: new Date().toISOString() });
                downloadBlob(pdf, `Delivery docket ${input.job.number}.pdf`);
              } catch {
                setError("The delivery docket couldn't be made. Reload the page and try again.");
              }
            })
          }
        >
          Print delivery docket
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
