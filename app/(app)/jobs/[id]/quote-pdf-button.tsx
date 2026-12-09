"use client";

import { useState, useTransition } from "react";
import { downloadBlob, fetchBytes, toPngOrJpg } from "@/lib/proofs/browser";
import { buildQuotePdf, type QuotePdfInput } from "@/lib/quotes/pdf";

export function QuotePdfButton({ input, logoUrl }: { input: Omit<QuotePdfInput, "logo" | "date">; logoUrl: string | null }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        className="btn-primary self-start"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            try {
              // A logo that won't load shouldn't stop the quote: it's made without it.
              const logo = logoUrl ? await fetchBytes(logoUrl).then(toPngOrJpg).catch(() => null) : null;
              const date = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "Australia/Brisbane" }).format(new Date());
              const pdf = await buildQuotePdf({ ...input, logo, date });
              downloadBlob(pdf, `Quote ${input.job.number}.pdf`);
            } catch {
              setError("The quote PDF couldn't be made. Reload the page and try again.");
            }
          })
        }
      >
        {pending ? "Making PDF…" : "Download quote PDF"}
      </button>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
