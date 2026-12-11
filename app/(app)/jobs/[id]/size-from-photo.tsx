"use client";

import { Camera, ChevronDown, Copy, Ruler, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  boxFromCorners,
  distancePx,
  estimateSignSize,
  formatEstimate,
  parseWidthMm,
  REFERENCE_PRESETS,
  type Box,
  type Point,
} from "@/lib/proofs/photo-estimate";

type Photo = { url: string; width: number; height: number };
type Mode = "reference" | "box";
type Drag =
  | { kind: "new"; mode: Mode; start: Point }
  | { kind: "ref"; end: 0 | 1 }
  | { kind: "corner"; opposite: Point };

const cornersOf = (b: Box): Point[] => [
  { x: b.x, y: b.y },
  { x: b.x + b.width, y: b.y },
  { x: b.x + b.width, y: b.y + b.height },
  { x: b.x, y: b.y + b.height },
];

/**
 * Rough sign size from a site photo (BRAINSTORM N13). The photo stays in the browser and is never uploaded.
 * Draw a line along something of known width, drag a box where the sign goes, and get an estimate.
 */
export function SizeFromPhoto() {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("reference");
  const [reference, setReference] = useState<[Point, Point] | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [preset, setPreset] = useState<string>("door");
  const [customText, setCustomText] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  // Photo pixels per screen pixel, so handles and lines stay finger-sized however big the photo is.
  const [unit, setUnit] = useState(1);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);

  useEffect(() => {
    if (!photo) return;
    const url = photo.url;
    const svg = svgRef.current;
    const measure = () => {
      const ctm = svgRef.current?.getScreenCTM();
      if (ctm && ctm.a > 0) setUnit(1 / ctm.a);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (svg) observer.observe(svg);
    return () => {
      observer.disconnect();
      URL.revokeObjectURL(url);
    };
  }, [photo]);

  function pickPhoto(file: File | undefined) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setPhoto({ url, width: img.naturalWidth, height: img.naturalHeight });
      setReference(null);
      setBox(null);
      setMode("reference");
      setCopied(null);
      setError(null);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError("That file couldn't be opened as a photo. Try a JPG or PNG.");
    };
    img.src = url;
  }

  function toPhoto(e: ReactPointerEvent<SVGSVGElement>): Point {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm || !photo) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return { x: Math.min(Math.max(p.x, 0), photo.width), y: Math.min(Math.max(p.y, 0), photo.height) };
  }

  function onPointerDown(e: ReactPointerEvent<SVGSVGElement>) {
    const p = toPhoto(e);
    const handle = (e.target as Element).getAttribute("data-handle");
    if (handle === "ref0" || handle === "ref1") drag.current = { kind: "ref", end: handle === "ref0" ? 0 : 1 };
    else if (handle?.startsWith("corner") && box) drag.current = { kind: "corner", opposite: cornersOf(box)[(Number(handle.slice(6)) + 2) % 4] };
    else drag.current = { kind: "new", mode, start: p };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }

  function onPointerMove(e: ReactPointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d) return;
    const p = toPhoto(e);
    if (d.kind === "ref") setReference((r) => (r ? (d.end === 0 ? [p, r[1]] : [r[0], p]) : r));
    else if (d.kind === "corner") setBox(boxFromCorners(d.opposite, p));
    // A new shape only replaces the old one once the finger has really moved, so a stray tap doesn't wipe it.
    else if (distancePx(d.start, p) > 6 * unit) {
      if (d.mode === "reference") setReference([d.start, p]);
      else setBox(boxFromCorners(d.start, p));
    }
  }

  function onPointerUp() {
    const d = drag.current;
    drag.current = null;
    // After the first reference line, move straight on to the sign box.
    if (d?.kind === "new" && d.mode === "reference" && reference && !box) setMode("box");
  }

  const presetMm = REFERENCE_PRESETS.find((p) => p.id === preset)?.mm;
  const referenceMm = preset === "custom" ? parseWidthMm(customText) : (presetMm ?? null);
  const size = reference && box && referenceMm ? estimateSignSize({ reference, referenceMm, box }) : null;
  const estimate = size ? formatEstimate(size) : null;

  let status = "Choose a photo to start.";
  if (photo && !reference) status = "Step 1: drag a line along something you know the width of, like a door.";
  else if (photo && preset === "custom" && !referenceMm) status = "Type the real width of the thing you drew the line along.";
  else if (photo && !box) status = "Step 2: drag a box where the sign will go.";
  else if (photo && !size) status = "The line or box is too small to measure. Drag it bigger.";

  const stroke = 3 * unit;
  const handle = (key: string, p: Point) => (
    <g key={key}>
      <circle cx={p.x} cy={p.y} r={12 * unit} fill="white" stroke="#1c1917" strokeWidth={stroke} pointerEvents="none" />
      {/* Invisible 48 px target so the handle is easy to grab with a finger. */}
      <circle data-handle={key} cx={p.x} cy={p.y} r={24 * unit} fill="transparent" className="cursor-move" />
    </g>
  );
  const label = (text: string, p: Point) => (
    <text
      x={p.x}
      y={p.y}
      fontSize={16 * unit}
      fontWeight={700}
      fill="#1c1917"
      stroke="white"
      strokeWidth={4 * unit}
      paintOrder="stroke"
      pointerEvents="none"
    >
      {text}
    </text>
  );

  return (
    <section aria-labelledby="size-photo-h">
      <details className="card group">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2">
          <Ruler size={20} aria-hidden />
          <h2 id="size-photo-h" className="section-title">
            Size from a photo
          </h2>
          <span className="text-sm text-muted">rough estimate for quoting</span>
          <ChevronDown size={20} aria-hidden className="ml-auto shrink-0 transition-transform group-open:rotate-180" />
        </summary>

        <div className="mt-3 flex flex-col gap-4">
          <p className="text-muted">
            Draw a line along something you know the width of, then a box where the sign goes. The photo stays on this device and isn&rsquo;t
            uploaded.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <label className={`${photo ? "btn-secondary" : "btn-primary"} cursor-pointer gap-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent`}>
              <Camera size={18} aria-hidden />
              {photo ? "Change photo" : "Choose or take a photo"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  pickPhoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          {error ? (
            <p role="alert" className="text-danger">
              {error}
            </p>
          ) : null}

          {photo ? (
            <>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 font-semibold">Real width of the reference</legend>
                <div className="flex flex-wrap gap-2">
                  {[...REFERENCE_PRESETS.map((p) => ({ id: p.id as string, text: `${p.label} ${p.mm} mm` })), { id: "custom", text: "Custom width" }].map((o) => (
                    <label
                      key={o.id}
                      className="btn-secondary cursor-pointer gap-2 has-checked:border-ink has-checked:bg-stone-100 dark:has-checked:bg-stone-700 has-focus-visible:outline-3 has-focus-visible:outline-accent"
                    >
                      <input type="radio" name="size-photo-ref" value={o.id} checked={preset === o.id} onChange={() => setPreset(o.id)} className="size-4 accent-ink" />
                      {o.text}
                    </label>
                  ))}
                </div>
                {preset === "custom" ? (
                  <label className="flex flex-col gap-1">
                    <span className="font-semibold">Width in mm</span>
                    <input
                      className="field w-40"
                      inputMode="numeric"
                      placeholder="e.g. 900"
                      value={customText}
                      onChange={(e) => setCustomText(e.target.value)}
                    />
                  </label>
                ) : null}
              </fieldset>

              <div role="group" aria-label="What you are drawing" className="flex flex-wrap gap-2">
                {(
                  [
                    ["reference", "1. Reference line"],
                    ["box", "2. Sign box"],
                  ] as const
                ).map(([m, text]) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => setMode(m)}
                    className={`btn-secondary ${mode === m ? "border-2 border-accent" : ""}`}
                  >
                    {text}
                    {mode === m ? <span className="ml-1 font-normal">(drawing)</span> : null}
                  </button>
                ))}
              </div>

              <p className="text-sm text-muted" aria-live="polite">
                {status}
              </p>

              <svg
                ref={svgRef}
                viewBox={`0 0 ${photo.width} ${photo.height}`}
                role="img"
                aria-label="Site photo. Drag on it to draw the reference line and the sign box."
                className="block h-auto max-h-[75vh] w-full touch-none select-none rounded-lg border border-line bg-stone-100"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              >
                <image href={photo.url} width={photo.width} height={photo.height} />
                {box ? (
                  <g pointerEvents="none">
                    <rect x={box.x} y={box.y} width={box.width} height={box.height} fill="rgb(255 255 255 / 0.15)" stroke="white" strokeWidth={stroke * 2.5} />
                    <rect x={box.x} y={box.y} width={box.width} height={box.height} fill="none" stroke="#1c1917" strokeWidth={stroke} />
                    {label("Sign", { x: box.x + 6 * unit, y: box.y - 8 * unit < 16 * unit ? box.y + 22 * unit : box.y - 8 * unit })}
                  </g>
                ) : null}
                {reference ? (
                  <g pointerEvents="none">
                    <line x1={reference[0].x} y1={reference[0].y} x2={reference[1].x} y2={reference[1].y} stroke="white" strokeWidth={stroke * 2.5} />
                    <line
                      x1={reference[0].x}
                      y1={reference[0].y}
                      x2={reference[1].x}
                      y2={reference[1].y}
                      stroke="#1c1917"
                      strokeWidth={stroke}
                      strokeDasharray={`${10 * unit} ${6 * unit}`}
                    />
                    {label("Reference", { x: (reference[0].x + reference[1].x) / 2 + 14 * unit, y: (reference[0].y + reference[1].y) / 2 - 14 * unit })}
                  </g>
                ) : null}
                {box ? cornersOf(box).map((c, i) => handle(`corner${i}`, c)) : null}
                {reference ? [handle("ref0", reference[0]), handle("ref1", reference[1])] : null}
              </svg>

              <div aria-live="polite" className="flex flex-col gap-2">
                {estimate ? (
                  <>
                    <p className="num font-heading text-2xl font-bold">{estimate}</p>
                    <p className="flex gap-2">
                      <TriangleAlert size={20} aria-hidden className="mt-0.5 shrink-0" />
                      <span>
                        <strong>Rough guide only.</strong> The angle of the photo (perspective) throws this out, more so if the sign is further
                        away or at a different depth than the reference. Measure on site before you make the sign.
                      </span>
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        className="btn-secondary gap-2"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(estimate);
                            setCopied(estimate);
                          } catch {
                            setCopied("failed");
                          }
                        }}
                      >
                        <Copy size={18} aria-hidden />
                        {copied === estimate ? "Copied" : "Copy size"}
                      </button>
                      {copied === "failed" ? <span className="text-danger">Couldn&rsquo;t copy. Select the size above and copy it yourself.</span> : null}
                    </div>
                  </>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      </details>
    </section>
  );
}
