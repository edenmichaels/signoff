"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { Field, FormMessage, SubmitButton, type FormState } from "@/components/form";
import { formatLength, fromMm, type Units } from "@/lib/calc/units";
import { deleteQuoteLine, saveQuoteLine } from "./quote-actions";

export type QuoteLine = {
  id: string;
  sign_type: string;
  width_mm: number;
  height_mm: number;
  qty: number;
  material_name: string;
  vinyl_m2: number;
  labour_hours: number;
};

const round = (n: number) => Math.round(n * 100) / 100;

export function QuoteLines({ jobId, units, lines }: { jobId: string; units: Units; lines: QuoteLine[] }) {
  const [adding, setAdding] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      {lines.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {lines.map((line) => (
            <li key={line.id}>
              <LineCard jobId={jobId} units={units} line={line} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">No quote yet. Add a line for each sign you&apos;re pricing.</p>
      )}
      {adding ? (
        <div className="card">
          <LineForm jobId={jobId} units={units} onDone={() => setAdding(false)} />
        </div>
      ) : (
        <div>
          <button type="button" className={lines.length ? "btn-secondary" : "btn-primary"} onClick={() => setAdding(true)}>
            Add a line
          </button>
        </div>
      )}
    </div>
  );
}

function LineCard({ jobId, units, line }: { jobId: string; units: Units; line: QuoteLine }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  if (editing) {
    return (
      <div className="card">
        <LineForm jobId={jobId} units={units} line={line} onDone={() => setEditing(false)} />
      </div>
    );
  }
  return (
    <div className="card flex flex-wrap items-start justify-between gap-2">
      <div>
        <p className="font-semibold">
          {line.sign_type} <span className="text-muted">× {line.qty}</span>
        </p>
        <p>
          {formatLength(line.width_mm, units)} × {formatLength(line.height_mm, units)}, {line.material_name}
        </p>
        <p className="text-sm text-muted">
          Vinyl {line.vinyl_m2} m² · Labour {line.labour_hours} h
        </p>
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
      </div>
      <div className="flex gap-2">
        <button type="button" className="btn-secondary" onClick={() => setEditing(true)}>
          Edit
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={pending}
          onClick={() => {
            if (!window.confirm(`Remove ${line.sign_type} from this quote?`)) return;
            startTransition(async () => {
              const result = await deleteQuoteLine(jobId, line.id);
              if (result.ok) router.refresh();
              else setError(result.message);
            });
          }}
        >
          Remove
        </button>
      </div>
    </div>
  );
}

function LineForm({ jobId, units, line, onDone }: { jobId: string; units: Units; line?: QuoteLine; onDone: () => void }) {
  const [state, action] = useActionState<FormState, FormData>(async (prev, form) => {
    const result = await saveQuoteLine(jobId, line?.id ?? null, prev, form);
    if (result.ok) onDone();
    return result;
  }, {});
  const px = `quote-${line?.id ?? "new"}`;
  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <FormMessage state={state} />
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_80px]">
        <Field idPrefix={px} name="sign_type" label="Sign type" required state={state} defaultValue={line?.sign_type ?? ""} hint="e.g. Shopfront fascia, A-frame" />
        <Field idPrefix={px} name="width" label={`Width (${units})`} required inputMode="decimal" state={state} defaultValue={line ? round(fromMm(line.width_mm, units)) : ""} />
        <Field idPrefix={px} name="height" label={`Height (${units})`} required inputMode="decimal" state={state} defaultValue={line ? round(fromMm(line.height_mm, units)) : ""} />
        <Field idPrefix={px} name="qty" label="Qty" required inputMode="numeric" state={state} defaultValue={line?.qty ?? 1} />
      </div>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
        <Field idPrefix={px} name="material_name" label="Material" required state={state} defaultValue={line?.material_name ?? ""} hint="e.g. 3 mm ACM" />
        <Field idPrefix={px} name="vinyl_m2" label="Vinyl (m²)" inputMode="decimal" state={state} defaultValue={line?.vinyl_m2 ?? ""} hint="Leave blank if none" />
        <Field idPrefix={px} name="labour_hours" label="Labour (hours)" inputMode="decimal" state={state} defaultValue={line?.labour_hours ?? ""} hint="Leave blank if none" />
      </div>
      <div className="flex gap-2">
        <SubmitButton>{line ? "Save line" : "Add line"}</SubmitButton>
        <button type="button" className="btn-secondary" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
