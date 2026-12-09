"use client";

import { useState, useTransition } from "react";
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
        <button type="button" className={hasList ? "btn-secondary" : "btn-primary"} disabled={pending} onClick={() => run(() => workOutMaterials(jobId))}>
          {hasList ? "Work out again" : "Work out materials"}
        </button>
        {hasList ? (
          <button type="button" className="btn-primary" disabled={pending || toOrder === 0} onClick={() => run(() => addToOrders(jobId))}>
            {toOrder ? `Add ${toOrder} to orders` : "Nothing left to order"}
          </button>
        ) : null}
      </div>
      {hasList ? <p className="text-sm text-muted">Tick anything you already have in the rack. The rest goes on an order to each supplier.</p> : null}
    </div>
  );
}
