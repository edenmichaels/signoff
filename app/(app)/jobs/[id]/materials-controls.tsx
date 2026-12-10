"use client";

import { useState, useTransition } from "react";
import { HelpTip } from "@/components/help";
import { addToOrders, setInRack, workOutMaterials, type MaterialsResult } from "./materials-actions";

export function InRackBox({ jobId, id, inRack, label, disabled }: { jobId: string; id: string; inRack: boolean; label: string; disabled: boolean }) {
  const [pending, start] = useTransition();
  const [checked, setChecked] = useState(inRack);
  return (
    <label className="flex items-center gap-2">
      <input
        type="checkbox"
        className="h-5 w-5"
        checked={checked}
        disabled={disabled || pending}
        aria-label={`${label} is in the rack`}
        onChange={(e) => {
          const next = e.target.checked;
          setChecked(next);
          start(() => setInRack(jobId, id, next));
        }}
      />
      <span className="text-sm">{checked ? "Yes" : "No"}</span>
    </label>
  );
}

export function MaterialsButtons({ jobId, hasList, toOrder }: { jobId: string; hasList: boolean; toOrder: number }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<MaterialsResult | null>(null);
  const run = (fn: () => Promise<MaterialsResult>) => start(async () => setResult(await fn()));
  return (
    <div className="flex flex-col gap-2">
      {result ? (
        <div role={result.ok ? "status" : "alert"} className={`rounded-lg border px-3 py-2 ${result.ok ? "border-green-700" : "border-danger text-danger"}`}>
          <p className="font-semibold">{result.message}</p>
          {result.notes?.length ? (
            <ul className="list-disc pl-5 text-sm">
              {result.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5">
          <button type="button" className={hasList ? "btn-secondary" : "btn-primary"} disabled={pending} onClick={() => run(() => workOutMaterials(jobId))}>
            {hasList ? "Work out again" : "Work out materials"}
          </button>
          <HelpTip label="working out materials">
            <span className="block">Counts what the approved (or latest) proof&apos;s signs need:</span>
            <span className="mt-1 block">Rolls: pieces fitted across the roll width, plus the waste % from Settings.</span>
            <span className="block">Lettering: only its coverage % of the sign face.</span>
            <span className="block">Sheets: whole sheets from the best cut layout.</span>
            <span className="block">Lengths: whole lengths, allowing for your saw blade width.</span>
            {hasList ? <span className="mt-1 block">Working it out again keeps lines already on an order.</span> : null}
          </HelpTip>
        </span>
        {hasList ? (
          <span className="inline-flex items-center gap-1.5">
            <button type="button" className="btn-primary" disabled={pending || toOrder === 0} onClick={() => run(() => addToOrders(jobId))}>
              {toOrder ? `Add ${toOrder} to orders` : "Nothing left to order"}
            </button>
            <HelpTip label="Add to orders">
              Adds each material to its supplier&apos;s open order. Check and send the orders from the Orders page.
            </HelpTip>
          </span>
        ) : null}
      </div>
      {hasList ? <p className="text-sm text-muted">Tick anything already in the rack (in the workshop): it won&apos;t be ordered. The rest goes on an order to each supplier.</p> : null}
    </div>
  );
}
