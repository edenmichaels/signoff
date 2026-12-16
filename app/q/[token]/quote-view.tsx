"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { RequiredLegend } from "@/components/help";
import { downloadBlob, fetchBytes, toPngOrJpg } from "@/lib/proofs/browser";
import { buildQuotePdf, depositNote } from "@/lib/quotes/pdf";
import type { QuoteSnapshot } from "@/lib/quotes/snapshot";
import { answerQuote, type QuoteAnswerResult } from "./actions";

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export function QuoteView({
  token,
  logo,
  quote,
  state,
  answer,
  expiresAt,
  brand,
}: {
  token: string;
  logo: string | null;
  quote: QuoteSnapshot;
  state: "active" | "accepted" | "declined";
  answer: { name: string; at: string } | null;
  /** The shop's main colour for the PDF, or null for SignOff's own. */
  brand: string | null;
  expiresAt: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"accept" | "decline">("accept");
  const [name, setName] = useState(quote.customer.contactName ?? "");
  const [agree, setAgree] = useState(false);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<Extract<QuoteAnswerResult, { ok: false }> | null>(null);
  const [pending, start] = useTransition();
  const [pdfPending, startPdf] = useTransition();
  const [pdfError, setPdfError] = useState(false);

  const submit = () =>
    start(async () => {
      setError(null);
      const r = await answerQuote(token, { accept: mode === "accept", name, agree, comment });
      if (!r.ok) return setError(r);
      router.refresh();
    });

  return (
    <>
      <header className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- signed storage URL */}
        {logo ? <img src={logo} alt={quote.shop.name} className="h-14 w-auto max-w-40 object-contain" /> : null}
        <div>
          <p className="font-semibold">{quote.shop.name}</p>
          {quote.shop.address ? <p className="text-sm text-muted">{quote.shop.address}</p> : null}
        </div>
      </header>

      <section aria-labelledby="quote-h" className="card flex flex-col gap-3">
        <div>
          <h1 id="quote-h" className="font-heading text-2xl font-bold">
            Quote {quote.job.number}
          </h1>
          <p>{quote.job.title}</p>
          <p className="text-sm text-muted">
            For {quote.customer.name}
            {quote.customer.siteAddress ? `, ${quote.customer.siteAddress}` : ""} · {quote.date}
          </p>
        </div>
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {quote.lines.map((l, i) => (
            <li key={i} className="flex justify-between gap-3 py-2">
              <span>
                <span className="font-semibold">{l.signType}</span>
                <span className="block text-sm text-muted">
                  {l.size}, {l.material}
                </span>
              </span>
              <span className="shrink-0">× {l.qty}</span>
            </li>
          ))}
        </ul>
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
          <dt>Subtotal</dt>
          <dd className="text-right">{quote.totals.subtotal}</dd>
          <dt>{quote.totals.taxLabel}</dt>
          <dd className="text-right">{quote.totals.tax}</dd>
          <dt className="font-heading text-lg font-bold">Total</dt>
          <dd className="text-right font-heading text-lg font-bold">{quote.totals.total}</dd>
        </dl>
        {quote.deposit ? <p className="font-semibold">{depositNote(quote.deposit)}.</p> : null}
        <button
          type="button"
          className="btn-secondary self-start"
          disabled={pdfPending}
          onClick={() =>
            startPdf(async () => {
              setPdfError(false);
              try {
                const bytes = logo ? await fetchBytes(logo).then(toPngOrJpg).catch(() => null) : null;
                downloadBlob(await buildQuotePdf({ ...quote, logo: bytes, brand }), `Quote ${quote.job.number}.pdf`);
              } catch {
                setPdfError(true);
              }
            })
          }
        >
          {pdfPending ? "Making PDF…" : "Download the quote (PDF)"}
        </button>
        {pdfError ? (
          <p role="alert" className="text-sm text-danger">
            The PDF couldn&apos;t be made. Reload the page and try again.
          </p>
        ) : null}
      </section>

      {state === "accepted" || state === "declined" ? (
        <div role="status" className={`card border-2 ${state === "accepted" ? "border-green-700" : "border-line"}`}>
          <p className="font-heading text-xl font-bold">{state === "accepted" ? "Quote accepted. Thank you!" : "Quote declined"}</p>
          <p>
            {state === "accepted"
              ? `${answer?.name ?? "You"} accepted this quote${answer ? ` on ${when(answer.at)}` : ""}. ${quote.shop.name} will be in touch about the next step.`
              : `${answer?.name ?? "You"} declined this quote${answer ? ` on ${when(answer.at)}` : ""}. ${quote.shop.name} has your reason and may send you a new quote.`}
          </p>
        </div>
      ) : (
        <section aria-labelledby="answer-h" className="card flex flex-col gap-4 border-2 border-accent">
          <h2 id="answer-h" className="font-heading text-xl font-bold">
            {mode === "accept" ? "Accept this quote" : "Decline this quote"}
          </h2>
          <RequiredLegend />
          {error ? (
            <p role="alert" className="font-semibold text-danger">
              {error.message}
            </p>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="quote-name" className="font-semibold">
              Your full name
              <Star />
            </label>
            <input
              id="quote-name"
              className="field"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={error?.field === "name"}
            />
          </div>
          {mode === "accept" ? (
            <>
              <label className="flex min-h-11 items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1 size-6 shrink-0 accent-accent"
                  checked={agree}
                  required
                  onChange={(e) => setAgree(e.target.checked)}
                  aria-invalid={error?.field === "agree"}
                />
                <span>
                  I accept this quote of {quote.totals.total}
                  {quote.deposit ? ` and will pay the ${quote.deposit.amount} deposit before work starts` : ""}.
                  <Star />
                </span>
              </label>
              <button type="button" className="btn-primary min-h-12 text-lg" disabled={pending} onClick={submit}>
                {pending ? "Saving…" : "Accept the quote"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setMode("decline");
                  setError(null);
                }}
              >
                Not going ahead? Decline it
              </button>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="quote-reason" className="font-semibold">
                  Why not? (it helps us fix it)
                  <Star />
                </label>
                <textarea
                  id="quote-reason"
                  className="field min-h-24"
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  aria-invalid={error?.field === "comment"}
                />
              </div>
              <button type="button" className="btn-primary min-h-12 text-lg" disabled={pending} onClick={submit}>
                {pending ? "Sending…" : "Decline the quote"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setMode("accept");
                  setError(null);
                }}
              >
                Back to accepting
              </button>
            </>
          )}
        </section>
      )}

      {state === "active" && expiresAt ? (
        <p className="text-center text-sm text-muted" suppressHydrationWarning>
          This private link works until {when(expiresAt)}.
        </p>
      ) : null}
    </>
  );
}

function Star() {
  return (
    <span aria-hidden="true" className="text-accent">
      {" "}
      *
    </span>
  );
}
