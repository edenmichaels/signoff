"use client";

import { useRouter } from "next/navigation";
import { useActionState, useRef, useState, useTransition } from "react";
import { Field, FormMessage, SubmitButton, type FormState } from "@/components/form";
import { HelpTip, RequiredLegend } from "@/components/help";
import { formatLength, fromMm, type Units } from "@/lib/calc/units";
import { applyCurrentRates, deleteQuoteLine, fillQuoteFromProof, saveQuoteLine, type FromProofResult } from "./quote-actions";

export type QuoteLine = {
  id: string;
  sign_type: string;
  width_mm: number;
  height_mm: number;
  qty: number;
  product_id: string | null;
  material_name: string;
  vinyl_m2: number;
  vinyl_product_id: string | null;
  labour_hours: number;
};

export type ProductOption = { id: string; name: string; category: string; isRoll: boolean };

const round = (n: number) => Math.round(n * 100) / 100;

export function QuoteLines({
  jobId,
  units,
  lines,
  products,
  locked,
}: {
  jobId: string;
  units: Units;
  lines: QuoteLine[];
  products: ProductOption[];
  /** A sent quote can't be edited until "Change the quote". */
  locked: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [fromProof, setFromProof] = useState<FromProofResult | null>(null);
  const [filling, startFill] = useTransition();
  const router = useRouter();
  return (
    <div className="flex flex-col gap-2">
      {fromProof ? (
        <div role={fromProof.ok ? "status" : "alert"} className={`rounded-lg border px-3 py-2 ${fromProof.ok ? "border-green-700" : "border-danger text-danger"}`}>
          <p className="font-semibold">{fromProof.message}</p>
          {fromProof.notes?.length ? (
            <ul className="list-disc pl-5 text-sm">
              {fromProof.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      {lines.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {lines.map((line) => (
            <li key={line.id}>
              <LineCard jobId={jobId} units={units} line={line} products={products} locked={locked} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">
          No quote yet. Press &ldquo;Start from the proof&rdquo; for a line per sign (it needs a proof with signs), or add lines by hand.
        </p>
      )}
      {locked ? null : adding ? (
        <div className="card">
          <LineForm jobId={jobId} units={units} products={products} onDone={() => setAdding(false)} />
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {lines.length === 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <button
                type="button"
                className="btn-primary"
                disabled={filling}
                onClick={() =>
                  startFill(async () => {
                    const result = await fillQuoteFromProof(jobId);
                    setFromProof(result);
                    if (result.ok) router.refresh();
                  })
                }
              >
                Start from the proof
              </button>
              <HelpTip label="Start from the proof">
                Adds one line per sign from the approved (or latest) proof, with its size and material. Check labour hours after.
              </HelpTip>
            </span>
          ) : null}
          <button type="button" className="btn-secondary" onClick={() => setAdding(true)}>
            Add a quote line
          </button>
        </div>
      )}
    </div>
  );
}

function LineCard({ jobId, units, line, products, locked }: { jobId: string; units: Units; line: QuoteLine; products: ProductOption[]; locked: boolean }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  if (editing) {
    return (
      <div className="card">
        <LineForm jobId={jobId} units={units} line={line} products={products} onDone={() => setEditing(false)} />
      </div>
    );
  }
  const vinylName = products.find((p) => p.id === line.vinyl_product_id)?.name;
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
          Vinyl {line.vinyl_m2} m²{vinylName ? ` (${vinylName})` : ""} · Labour {line.labour_hours} h
        </p>
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
      </div>
      {locked ? null : (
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
      )}
    </div>
  );
}

function ProductSelect({
  id,
  name,
  products,
  defaultValue,
  emptyLabel,
  onPick,
}: {
  id: string;
  name: string;
  products: ProductOption[];
  defaultValue: string;
  emptyLabel: string;
  onPick?: (p: ProductOption | undefined) => void;
}) {
  return (
    <select id={id} name={name} className="field" defaultValue={defaultValue} onChange={(e) => onPick?.(products.find((p) => p.id === e.target.value))}>
      <option value="">{emptyLabel}</option>
      {[...new Set(products.map((p) => p.category))].map((cat) => (
        <optgroup key={cat} label={cat}>
          {products
            .filter((p) => p.category === cat)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </optgroup>
      ))}
    </select>
  );
}

function LineForm({ jobId, units, line, products, onDone }: { jobId: string; units: Units; line?: QuoteLine; products: ProductOption[]; onDone: () => void }) {
  const nameRef = useRef<HTMLInputElement>(null);
  // The server fills a blank name from the picked product, so the name is only required when nothing is picked.
  const [picked, setPicked] = useState(Boolean(line?.product_id));
  const [state, action] = useActionState<FormState, FormData>(async (prev, form) => {
    const result = await saveQuoteLine(jobId, line?.id ?? null, prev, form);
    if (result.ok) onDone();
    return result;
  }, {});
  const px = `quote-${line?.id ?? "new"}`;
  const rolls = products.filter((p) => p.isRoll);
  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <FormMessage state={state} />
      <RequiredLegend />
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_80px]">
        <Field idPrefix={px} name="sign_type" label="Sign type" required state={state} defaultValue={line?.sign_type ?? ""} hint="e.g. Shopfront fascia, A-frame" />
        <Field idPrefix={px} name="width" label={`Width (${units})`} required inputMode="decimal" state={state} defaultValue={line ? round(fromMm(line.width_mm, units)) : ""} />
        <Field idPrefix={px} name="height" label={`Height (${units})`} required inputMode="decimal" state={state} defaultValue={line ? round(fromMm(line.height_mm, units)) : ""} />
        <Field idPrefix={px} name="qty" label="How many" required inputMode="numeric" state={state} defaultValue={line?.qty ?? 1} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {products.length > 0 ? (
          <Field
            idPrefix={px}
            name="product_id"
            label="Material from your list"
            state={state}
            hint="Gets priced from your saved buy price"
            help="Pick from your Materials list so it's priced. Not listed? Add it under Materials first."
          >
            <ProductSelect
              id={`${px}-product_id`}
              name="product_id"
              products={products}
              defaultValue={state.values?.product_id ?? line?.product_id ?? ""}
              emptyLabel="Not on the list (won't be priced)"
              onPick={(p) => {
                setPicked(Boolean(p));
                if (p && nameRef.current) nameRef.current.value = p.name;
              }}
            />
          </Field>
        ) : null}
        <Field
          idPrefix={px}
          name="material_name"
          label="Material name"
          required={products.length === 0 || !picked}
          state={state}
          defaultValue={line?.material_name ?? ""}
          hint="What the customer sees, e.g. 3 mm ACM white"
          ref={nameRef}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field
          idPrefix={px}
          name="vinyl_m2"
          label="Vinyl for this line (m²)"
          inputMode="decimal"
          state={state}
          defaultValue={line?.vinyl_m2 || ""}
          hint="All signs on the line together. Blank if none"
          help="Square metres of cut vinyl lettering or graphics on this line. It's priced from the vinyl roll you pick."
        />
        {rolls.length > 0 ? (
          <Field
            idPrefix={px}
            name="vinyl_product_id"
            label="Vinyl roll used"
            state={state}
            helpEssential
            help="Priced as metres off this roll: m² fitted across its width, plus waste %. Per-roll prices round up to whole rolls."
          >
            <ProductSelect
              id={`${px}-vinyl_product_id`}
              name="vinyl_product_id"
              products={rolls}
              defaultValue={state.values?.vinyl_product_id ?? line?.vinyl_product_id ?? ""}
              emptyLabel="Choose a vinyl"
            />
          </Field>
        ) : null}
        <Field idPrefix={px} name="labour_hours" label="Labour for this line (hours)" inputMode="decimal" state={state} defaultValue={line?.labour_hours || ""} hint="Design, production and install. Blank if none" helpEssential help="These hours times the labour rate on this quote." />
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

export function RatesNote({ jobId, outOfDate, noLabourRate, taxName }: { jobId: string; outOfDate: boolean; noLabourRate: boolean; taxName: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  return (
    <div className="flex flex-col gap-2 text-sm text-muted">
      <p>
        Buy prices are today&apos;s, ex {taxName}. Labour rate, markup and {taxName} are locked from when this quote was started.
      </p>
      {noLabourRate && !outOfDate ? <p>The labour rate is 0. Set it in Settings, then come back and use the new rates.</p> : null}
      {outOfDate ? (
        <div className="flex flex-wrap items-center gap-2">
          <p>Your Settings have different rates now.</p>
          <span className="inline-flex items-center gap-1.5">
            <button
              type="button"
              className="btn-secondary"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await applyCurrentRates(jobId);
                  if (result.ok) router.refresh();
                  else setError(result.message);
                })
              }
            >
              Use today&apos;s rates
            </button>
            <HelpTip essential label="Use today's rates">
              Copies your current Settings labour rate, markup and {taxName} onto this quote only. Other quotes keep theirs.
            </HelpTip>
          </span>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
