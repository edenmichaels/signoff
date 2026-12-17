"use client";

import { MessageSquareText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { HelpTip } from "@/components/help";
import { smsHref } from "@/lib/proofs/sms-link";
import { quoteSmsBody } from "@/lib/quotes/sms";
import { changeSentQuote, recordQuoteAnswer, sendQuoteToCustomer, type SendQuoteResult } from "./quote-actions";

export type QuoteSendData = {
  jobId: string;
  jobTitle: string;
  shopName: string;
  status: "draft" | "sent" | "accepted" | "declined";
  sentAt: string | null;
  sentTotal: string | null;
  linkExpiresAt: string | null;
  answer: {
    name: string;
    at: string;
    via: "link" | "shop";
    comment: string | null;
  } | null;
  customer: {
    email: string | null;
    phone: string | null;
    contactName: string | null;
  };
  emailReady: boolean;
  /** Some materials aren't priced, so the total may be too low. */
  unpriced: boolean;
};

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Australia/Brisbane",
  }).format(new Date(iso));

export function QuoteSend({ data }: { data: QuoteSendData }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState(data.customer.email ?? "");
  const [emailIt, setEmailIt] = useState(data.emailReady && Boolean(data.customer.email));
  const [result, setResult] = useState<Extract<SendQuoteResult, { ok: true }> | null>(null);

  const send = () =>
    start(async () => {
      setError(null);
      const r = await sendQuoteToCustomer(data.jobId, { email, emailIt });
      if (!r.ok) return setError(r.message);
      setResult(r);
      router.refresh();
    });
  const change = () => {
    const warning =
      data.status === "accepted"
        ? "The customer has accepted this quote. Change it anyway? You'll need to send it again and they'll need to accept the new one."
        : "Change the quote? The customer's link stops working until you send it again.";
    if (!window.confirm(warning)) return;
    start(async () => {
      setError(null);
      setResult(null);
      const r = await changeSentQuote(data.jobId);
      if (!r.ok) return setError(r.message);
      router.refresh();
    });
  };

  return (
    <div className="card flex flex-col gap-3" aria-labelledby="quote-send-h">
      <div className="flex flex-wrap items-center gap-2">
        <h3 id="quote-send-h" className="font-heading text-lg font-bold">
          Send to the customer
        </h3>
        <StatusBadge status={data.status} />
        <HelpTip essential label="sending the quote">
          Makes a private link where the customer reads the quote on their phone and accepts it or says why not. Once sent, the quote is locked so it
          can&apos;t change under them. Press &ldquo;Change the quote&rdquo; to edit it again.
        </HelpTip>
      </div>

      {data.status === "draft" ? (
        <>
          {data.unpriced ? (
            <p className="text-danger">Some materials aren&apos;t priced (see the red box above), so check the total is right before you send it.</p>
          ) : null}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="quote-email" className="font-semibold">
                Customer email
              </label>
              <input
                id="quote-email"
                type="email"
                inputMode="email"
                className="field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </div>
            <label className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                className="size-5 accent-accent"
                checked={emailIt}
                disabled={!data.emailReady}
                onChange={(e) => setEmailIt(e.target.checked)}
              />
              Email the link to them
              {!data.emailReady ? <span className="text-sm text-muted">(email isn&apos;t set up yet, so copy or text the link instead)</span> : null}
            </label>
            <button type="button" className="btn-primary self-start" disabled={pending} onClick={send}>
              {pending ? "Sending…" : emailIt ? "Send the quote" : "Make the customer link"}
            </button>
          </div>
        </>
      ) : null}

      {data.status === "sent" ? (
        <div className="flex flex-col gap-2">
          <p>
            Sent {data.sentAt ? when(data.sentAt) : ""} for <strong>{data.sentTotal}</strong>. Waiting for the customer.
            {data.linkExpiresAt ? <span className="text-muted"> The link works until {when(data.linkExpiresAt)}.</span> : null}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-secondary"
              disabled={pending}
              onClick={() => {
                if (window.confirm("Make a new link? The link you already sent will stop working, so send the customer the new one.")) send();
              }}
            >
              Make a new link
            </button>
            <button type="button" className="btn-secondary" disabled={pending} onClick={change}>
              Change the quote
            </button>
          </div>
          <PhoneAnswer jobId={data.jobId} defaultName={data.customer.contactName ?? ""} />
        </div>
      ) : null}

      {data.status === "accepted" || data.status === "declined" ? (
        <div className="flex flex-col gap-2">
          <p>
            {data.status === "accepted" ? "Accepted" : "Declined"} by <strong>{data.answer?.name}</strong>
            {data.answer ? ` on ${when(data.answer.at)}` : ""}
            {data.answer?.via === "shop" ? " (recorded by the office)" : " (online)"}. Quote total {data.sentTotal}.
          </p>
          {data.answer?.comment ? <blockquote className="border-l-4 border-line pl-3 italic">{data.answer.comment}</blockquote> : null}
          <button type="button" className="btn-secondary self-start" disabled={pending} onClick={change}>
            Change the quote
          </button>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
      {result ? <LinkResult result={result} data={data} /> : null}
    </div>
  );
}

function StatusBadge({ status }: { status: QuoteSendData["status"] }) {
  const look = {
    draft: ["Not sent", "border-line text-muted"],
    sent: ["Sent", "border-accent text-accent"],
    accepted: ["Accepted", "border-green-700 bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-200"],
    declined: ["Declined", "border-danger text-danger"],
  }[status];
  return <span className={`rounded-full border px-2.5 py-0.5 text-sm font-semibold ${look[1]}`}>{look[0]}</span>;
}

function LinkResult({ result, data }: { result: Extract<SendQuoteResult, { ok: true }>; data: QuoteSendData }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-accent bg-orange-50 p-3 dark:bg-orange-950" role="status">
      <p className="font-semibold">
        {result.emailed ? "Emailed to the customer. " : ""}Here is the customer&apos;s quote link. It is only shown once, so copy it now.
      </p>
      {result.emailNote ? <p className="text-danger">{result.emailNote}</p> : null}
      <input aria-label="Customer quote link" readOnly value={result.url} className="field font-mono text-sm" onFocus={(e) => e.target.select()} />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-secondary"
          onClick={async () => {
            await navigator.clipboard.writeText(result.url);
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy link"}
        </button>
        <a
          className="btn-secondary gap-2"
          href={smsHref(
            data.customer.phone,
            quoteSmsBody({
              contactName: data.customer.contactName,
              jobTitle: data.jobTitle,
              link: result.url,
              shopName: data.shopName,
            }),
          )}
        >
          <MessageSquareText aria-hidden size={18} />
          Text it
        </a>
      </div>
    </div>
  );
}

/** The customer said yes or no by phone, email or in person. */
function PhoneAnswer({ jobId, defaultName }: { jobId: string; defaultName: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(defaultName);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!open) {
    return (
      <button type="button" className="btn-secondary self-start" onClick={() => setOpen(true)}>
        Customer answered by phone or email
      </button>
    );
  }
  const answer = (accept: boolean) =>
    start(async () => {
      setError(null);
      const r = await recordQuoteAnswer(jobId, { accept, name, comment });
      if (!r.ok) return setError(r.message);
      setOpen(false);
      router.refresh();
    });
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line p-3">
      <label htmlFor="phone-answer-name" className="font-semibold">
        Who said it?
      </label>
      <input id="phone-answer-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
      <label htmlFor="phone-answer-note" className="font-semibold">
        Note <span className="font-normal text-muted">(needed if they said no)</span>
      </label>
      <textarea id="phone-answer-note" className="field" rows={2} value={comment} onChange={(e) => setComment(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" disabled={pending} onClick={() => answer(true)}>
          They said yes
        </button>
        <button type="button" className="btn-secondary" disabled={pending} onClick={() => answer(false)}>
          They said no
        </button>
        <button type="button" className="btn-secondary" disabled={pending} onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
