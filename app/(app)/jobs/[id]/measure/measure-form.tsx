"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Check, Plus, Save, Trash2 } from "lucide-react";
import type { Units } from "@/lib/calc/units";
import { ACCESS, MAX_SPOTS, SURFACES, surveyUnitLabels, type SpotInput } from "@/lib/jobs/survey";
import { saveSurvey } from "./actions";

type Spot = SpotInput & { key: number };

const blank = (key: number): Spot => ({ key, name: "", width: "", height: "", surface: "", ground: "", access: "", note: "" });

const bigNumber = "field min-h-14 w-full text-2xl font-semibold tabular-nums";

/** Phone-first site measure: a list of sign spots, saved as one dated block at the end of the job notes. */
export function MeasureForm({ jobId, units }: { jobId: string; units: Units }) {
  const router = useRouter();
  const [spots, setSpots] = useState<Spot[]>([blank(1)]);
  const nextKey = useRef(2);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const labels = surveyUnitLabels(units);

  const change = (key: number, field: keyof SpotInput, value: string) =>
    setSpots((all) => all.map((s) => (s.key === key ? { ...s, [field]: value } : s)));

  function addSpot() {
    const key = nextKey.current++;
    setSpots((all) => [...all, blank(key)]);
    // Jump to the new spot's name box so the next thing to do is type.
    requestAnimationFrame(() => document.getElementById(`spot-${key}-name`)?.focus());
  }

  function removeSpot(key: number) {
    setSpots((all) => all.filter((s) => s.key !== key));
    setErrors({});
  }

  function save() {
    setMessage("");
    startTransition(async () => {
      const result = await saveSurvey({ jobId, spots: spots.map(({ name, width, height, surface, ground, access, note }) => ({ name, width, height, surface, ground, access, note })) });
      if (result.ok) {
        router.push(`/jobs/${jobId}`);
        return;
      }
      setErrors(result.errors ?? {});
      setMessage(result.message);
    });
  }

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <p className="text-muted">
        Add each spot a sign will go. Leave out anything you don&apos;t know. Saving adds this to the end of the job notes; nothing already there
        is changed.
      </p>

      <ol className="flex flex-col gap-4">
        {spots.map((spot, i) => {
          const id = (f: string) => `spot-${spot.key}-${f}`;
          const err = (f: string) => errors[`spots.${i}.${f}`];
          const described = (f: string) => (err(f) ? `${id(f)}-error` : undefined);
          const errorText = (f: string) =>
            err(f) ? (
              <p id={`${id(f)}-error`} className="text-sm font-semibold text-danger">
                {err(f)}
              </p>
            ) : null;
          return (
            <li key={spot.key} className="card flex flex-col gap-4" aria-label={`Spot ${i + 1}`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="card-title">Spot {i + 1}</h2>
                {spots.length > 1 ? (
                  <button type="button" onClick={() => removeSpot(spot.key)} className="btn-secondary min-h-12 gap-2">
                    <Trash2 size={18} aria-hidden="true" />
                    Remove
                    <span className="sr-only"> spot {i + 1}</span>
                  </button>
                ) : null}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor={id("name")} className="font-semibold">
                  Where on the building
                  <span aria-hidden="true" className="text-accent">
                    {" "}
                    *
                  </span>
                </label>
                <input
                  id={id("name")}
                  value={spot.name}
                  onChange={(e) => change(spot.key, "name", e.target.value)}
                  placeholder="e.g. Above front door"
                  required
                  maxLength={100}
                  enterKeyHint="next"
                  aria-invalid={Boolean(err("name"))}
                  aria-describedby={described("name")}
                  className="field min-h-14 text-lg"
                />
                {errorText("name")}
              </div>

              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1.5 font-semibold">Size ({labels.size})</legend>
                <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                  {(["width", "height"] as const).map((f, n) => (
                    <div key={f} className={`flex flex-col gap-1 ${n === 1 ? "col-start-3" : ""}`}>
                      <label htmlFor={id(f)} className="text-sm font-semibold text-muted">
                        {f === "width" ? "Width" : "Height"}
                      </label>
                      <input
                        id={id(f)}
                        value={spot[f]}
                        onChange={(e) => change(spot.key, f, e.target.value)}
                        inputMode="decimal"
                        autoComplete="off"
                        enterKeyHint="next"
                        placeholder="0"
                        aria-invalid={Boolean(err(f))}
                        aria-describedby={described(f)}
                        className={bigNumber}
                      />
                    </div>
                  ))}
                  <span aria-hidden="true" className="col-start-2 row-start-1 self-end pb-3 text-2xl text-muted">
                    ×
                  </span>
                </div>
                {errorText("width")}
                {errorText("height")}
              </fieldset>

              <ChoiceGroup legend="Wall surface" name={id("surface")} options={SURFACES} value={spot.surface} onChange={(v) => change(spot.key, "surface", v)} />

              <div className="flex flex-col gap-1.5">
                <label htmlFor={id("ground")} className="font-semibold">
                  Height off the ground ({labels.ground})
                </label>
                <input
                  id={id("ground")}
                  value={spot.ground}
                  onChange={(e) => change(spot.key, "ground", e.target.value)}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder={units === "in" ? "e.g. 10" : "e.g. 3.2"}
                  aria-invalid={Boolean(err("ground"))}
                  aria-describedby={described("ground")}
                  className={bigNumber}
                />
                {errorText("ground")}
              </div>

              <ChoiceGroup legend="Access" name={id("access")} options={ACCESS} value={spot.access} onChange={(v) => change(spot.key, "access", v)} />

              <div className="flex flex-col gap-1.5">
                <label htmlFor={id("note")} className="font-semibold">
                  Note
                </label>
                <textarea
                  id={id("note")}
                  value={spot.note}
                  onChange={(e) => change(spot.key, "note", e.target.value)}
                  rows={2}
                  maxLength={300}
                  placeholder="e.g. Power point on the left, awning in the way"
                  aria-invalid={Boolean(err("note"))}
                  aria-describedby={described("note")}
                  className="field py-2 text-base"
                />
                {errorText("note")}
              </div>
            </li>
          );
        })}
      </ol>

      {spots.length < MAX_SPOTS ? (
        <button type="button" onClick={addSpot} className="btn-secondary min-h-14 w-full gap-2 text-lg">
          <Plus size={20} aria-hidden="true" />
          Add another spot
        </button>
      ) : null}

      {/* Stays in reach of the thumb above the phone's bottom menu while scrolling. */}
      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] flex flex-col gap-2 rounded-xl border border-line bg-surface p-2 shadow-lg md:bottom-2">
        {message ? (
          <p role="alert" className="rounded-lg border border-danger px-3 py-2 font-semibold text-danger">
            {message}
          </p>
        ) : null}
        <button type="submit" disabled={pending} className="btn-primary min-h-14 w-full gap-2 text-lg">
          <Save size={20} aria-hidden="true" />
          {pending ? "Saving…" : `Save ${spots.length} spot${spots.length === 1 ? "" : "s"} to job notes`}
        </button>
      </div>
    </form>
  );
}

/** Big tap-to-pick buttons (radio buttons underneath). The picked one gets a tick and a dark border, not just a colour. Tap it again to clear. */
function ChoiceGroup({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 font-semibold">{legend}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {options.map((o) => {
          const picked = value === o;
          return (
            <label
              key={o}
              className={`flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 px-3 text-base has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
                picked ? "border-ink bg-stone-100 font-bold dark:bg-stone-700" : "border-line bg-surface font-semibold"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={o}
                checked={picked}
                onChange={() => onChange(o)}
                onClick={() => {
                  if (picked) onChange("");
                }}
                className="sr-only"
              />
              {picked ? <Check size={18} aria-hidden="true" /> : null}
              {o}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
