"use client";

import { useActionState, useState, useTransition } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form";
import { HelpTip } from "@/components/help";
import { UNIT_LABELS } from "@/lib/materials/format";
import { changeLineQty, emailOrder, markSent, removeLine, saveOrderNotes, type OrderActionResult } from "../actions";

export function LineQtyForm({ orderId, lineId, qty, unit, label }: { orderId: string; lineId: string; qty: number; unit: string; label: string }) {
  const [state, action] = useActionState<FormState, FormData>(changeLineQty.bind(null, orderId, lineId), {});
  const id = `qty-${lineId}`;
  return (
    <form action={action} className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <label htmlFor={id} className="sr-only">
          Quantity of {label}
        </label>
        <input id={id} name="qty" inputMode="decimal" defaultValue={state.values?.qty ?? String(qty)} className="field w-24" />
        <span className="text-sm text-muted">{UNIT_LABELS[unit]?.[1] ?? unit}</span>
        <button type="submit" className="btn-secondary">
          Save
        </button>
      </div>
      {state.message && !state.ok ? (
        <p role="alert" className="text-sm font-semibold text-danger">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

export function RemoveLineButton({ orderId, lineId, label }: { orderId: string; lineId: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" className="btn-secondary" disabled={pending} aria-label={`Remove ${label}`} onClick={() => {
        if (!window.confirm(`Remove ${label || "this line"} from this order?`)) return;
        start(() => removeLine(orderId, lineId));
      }}>
      Remove
    </button>
  );
}

export function NotesForm({ orderId, notes }: { orderId: string; notes: string | null }) {
  const [state, action] = useActionState<FormState, FormData>(saveOrderNotes.bind(null, orderId), {});
  return (
    <form action={action} className="card flex flex-col gap-2">
      <FormMessage state={state} />
      <label htmlFor="order-notes" className="font-semibold">
        Note for the supplier
      </label>
      <textarea id="order-notes" name="notes" rows={2} defaultValue={String(state.values?.notes ?? notes ?? "")} className="field py-2" placeholder="e.g. Please deliver before Friday" />
      <div>
        <SubmitButton>Save note</SubmitButton>
      </div>
    </form>
  );
}

export function SendButtons({ orderId, canEmail, mailto, phone }: { orderId: string; canEmail: boolean; mailto: string; phone: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<OrderActionResult | null>(null);
  const [openedMail, setOpenedMail] = useState(false);
  const run = (fn: () => Promise<OrderActionResult>) => start(async () => setResult(await fn()));
  return (
    <section aria-labelledby="send-h" className="card flex flex-col gap-3">
      <h2 id="send-h" className="font-heading text-xl font-bold">
        Send the order
      </h2>
      {result ? (
        <p role={result.ok ? "status" : "alert"} className={`font-semibold ${result.ok ? "text-green-800" : "text-danger"}`}>
          {result.message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {canEmail ? (
          <button type="button" className="btn-primary" disabled={pending} onClick={() => run(() => emailOrder(orderId))}>
            {pending ? "Sending…" : "Email order to supplier"}
          </button>
        ) : null}
        <a href={mailto} className={canEmail ? "btn-secondary" : "btn-primary"} onClick={() => setOpenedMail(true)}>
          Open in my email app
        </a>
        <a href={`tel:${phone.replace(/\s/g, "")}`} className="btn-secondary">
          Call {phone}
        </a>
      </div>
      {!canEmail ? (
        <p className="text-sm text-muted">
          The app can&apos;t send emails itself yet, so this opens your own email with the order typed out.
        </p>
      ) : null}
      <p className="flex items-center gap-1.5 text-sm text-muted">
        <span>Once it&apos;s gone, mark it so it moves to &quot;waiting to arrive&quot;:</span>
        <HelpTip label="marking it sent">If you used your email app or phoned, press one of these. New materials after this start a fresh order.</HelpTip>
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={openedMail ? "btn-primary" : "btn-secondary"} disabled={pending} onClick={() => run(() => markSent(orderId, "email"))}>
          I emailed it
        </button>
        <button type="button" className="btn-secondary" disabled={pending} onClick={() => run(() => markSent(orderId, "phone"))}>
          I phoned it through
        </button>
      </div>
    </section>
  );
}
