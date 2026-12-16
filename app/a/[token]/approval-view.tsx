"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { HelpTip, RequiredLegend } from "@/components/help";
import { formatLength, type Units } from "@/lib/calc/units";
import type { MockupPlacement } from "@/lib/proofs/pdf";
import { COVERAGE_LABELS } from "@/lib/proofs/schema";
import type { Coverage } from "@/lib/proofs/title-block";
import { approveProof, requestChanges } from "./actions";

export type ApprovalData = {
  token: string;
  shop: { name: string; logo: string | null; units: Units; disclaimer: string };
  /** vehicle: the car's details in words on a car job ("" if none filled in); null on a sign job. */
  job: { number: string; title: string; customer: string | null; site: string | null; vehicle: string | null };
  proof: {
    revision: string;
    status: string;
    /** Null on a car proof made without a real size. */
    size: { widthMm: number; heightMm: number } | null;
    /** Width ÷ height of the picture. */
    aspect: number;
    image: string | null;
    pdf: string | null;
  };
  mockup: { photo: string; placement: MockupPlacement } | null;
  items: {
    name: string;
    width_mm: number;
    height_mm: number;
    qty: number;
    fixing: string | null;
    materials: { name: string; coverage: Coverage; colour_code: string | null }[];
  }[];
  approval: { name: string; at: string } | null;
  comments: {
    revision: string;
    current: boolean;
    name: string | null;
    comment: string;
    pin_x: number | null;
    pin_y: number | null;
    at: string;
  }[];
  expiresAt: string;
};

type Pin = { x: number; y: number; text: string };

function when(iso: string) {
  return new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(
    new Date(iso),
  );
}

export function ApprovalView({ data }: { data: ApprovalData }) {
  const { shop, job, proof } = data;
  const router = useRouter();
  const [mode, setMode] = useState<"approve" | "changes">("approve");
  const [pins, setPins] = useState<Pin[]>([]);
  const [general, setGeneral] = useState("");
  const [name, setName] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const open = proof.status === "sent";
  const currentComments = data.comments.filter((c) => c.current);
  const earlierComments = data.comments.filter((c) => !c.current);
  const aspect = proof.aspect;
  const car = job.vehicle !== null;

  function onImageTap(e: React.MouseEvent<HTMLDivElement>) {
    if (!open || mode !== "changes") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    setPins((p) => [...p, { x, y, text: "" }]);
  }

  function submitApproval() {
    setError(null);
    startTransition(async () => {
      const r = await approveProof(data.token, { name, agree });
      if (!r.ok) setError({ message: r.message, field: r.field });
      else router.refresh();
    });
  }

  function submitChanges() {
    setError(null);
    const comments = [
      ...pins.map((p) => ({ text: p.text, pin: { x: p.x, y: p.y } })),
      ...(general.trim() ? [{ text: general, pin: null }] : []),
    ].filter((c) => c.text.trim());
    if (comments.length === 0) {
      setError({ message: "Write at least one comment about what to change.", field: "comments" });
      return;
    }
    startTransition(async () => {
      const r = await requestChanges(data.token, { name, comments });
      if (!r.ok) setError({ message: r.message, field: r.field });
      else router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-3">
        {shop.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shop.logo} alt={shop.name} className="max-h-12 w-auto" />
        ) : (
          <p className="font-heading text-xl font-bold">{shop.name}</p>
        )}
      </header>

      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1.5">
          <p className="font-heading font-bold text-accent">
            {job.number} · Rev {proof.revision}
          </p>
          <HelpTip essential label={`Rev ${proof.revision}`}>
            Rev {proof.revision} is the version of your proof you&apos;re looking at. If you ask for changes, the new version gets the next letter (Rev A, then B, then C).
          </HelpTip>
        </div>
        <h1 className="font-heading text-2xl font-bold sm:text-3xl">{job.title}</h1>
        {job.customer ? <p className="text-muted">For {job.customer}{job.site ? `, ${job.site}` : ""}</p> : null}
        {job.vehicle ? <p className="text-muted">Vehicle: {job.vehicle}</p> : null}
      </div>

      <StatusBanner data={data} />

      <section aria-label="The proof" className="flex flex-col gap-2">
        {open && mode === "changes" ? (
          <p className="rounded-lg bg-orange-50 px-3 py-2 font-semibold">
            Tap the picture on each spot you want changed. Each tap adds a numbered pin; say what to change below.
          </p>
        ) : null}
        <div
          className={`relative w-full overflow-hidden rounded-lg border border-line bg-white ${open && mode === "changes" ? "cursor-crosshair" : ""}`}
          style={{ aspectRatio: String(aspect) }}
          onClick={onImageTap}
          data-testid="proof-image"
        >
          {proof.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={proof.image} alt={`Proof Rev ${proof.revision}`} className="h-full w-full object-contain" draggable={false} />
          ) : null}
          {currentComments.map((c, i) =>
            c.pin_x !== null && c.pin_y !== null ? <PinMark key={`c${i}`} x={c.pin_x} y={c.pin_y} label={String(i + 1)} muted /> : null,
          )}
          {pins.map((p, i) => (
            <PinMark key={`p${i}`} x={p.x} y={p.y} label={String(i + 1)} />
          ))}
        </div>
        {proof.size ? (
          <div className="flex items-center gap-1.5">
            <p className="font-semibold">
              Finished size: {formatLength(proof.size.widthMm, shop.units)} wide × {formatLength(proof.size.heightMm, shop.units)} high
            </p>
            <HelpTip essential label="finished size">
              {car
                ? "The real size of the printed design. Check it suits your vehicle."
                : "The real size of the sign once it's made. Check it fits the space where it's going."}
            </HelpTip>
          </div>
        ) : (
          <p className="text-sm text-muted">This drawing isn&apos;t to scale.</p>
        )}
        {proof.pdf ? (
          <a href={proof.pdf} className="btn-secondary self-start" target="_blank" rel="noreferrer">
            Download the full proof (PDF)
          </a>
        ) : null}
      </section>

      {data.mockup ? (
        <section aria-labelledby="mockup-h" className="flex flex-col gap-2">
          <h2 id="mockup-h" className="font-heading text-lg font-bold">
            {car ? "How it could look on your vehicle" : "How it could look on site"}
          </h2>
          <div className="relative w-full overflow-hidden rounded-lg border border-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={data.mockup.photo} alt={car ? "Photo of the vehicle with the design placed on it" : "Site photo with the sign placed on it"} className="block w-full" />
            {proof.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={proof.image}
                alt=""
                className="absolute"
                style={{
                  left: `${data.mockup.placement.x * 100}%`,
                  top: `${data.mockup.placement.y * 100}%`,
                  width: `${data.mockup.placement.width * 100}%`,
                  aspectRatio: String(aspect),
                  transform: `rotate(${data.mockup.placement.rotation}deg)`,
                  transformOrigin: "top left",
                }}
              />
            ) : null}
          </div>
          <p className="text-sm text-muted">For illustration only, not to scale.</p>
        </section>
      ) : null}

      {data.items.length > 0 ? (
        <section aria-labelledby="items-h" className="card flex flex-col gap-3">
          <div className="flex items-center gap-1.5">
            <h2 id="items-h" className="font-heading text-lg font-bold">
              What we&apos;ll make
            </h2>
            <HelpTip essential label="materials">
              {car
                ? "What each panel is printed on and laminated with."
                : "What each sign is made from. Backing is the main panel; lettering is the letters or graphics on it."}
            </HelpTip>
          </div>
          <ul className="flex flex-col gap-3">
            {data.items.map((it, i) => (
              <li key={i}>
                <p className="font-semibold">
                  {it.name} × {it.qty}
                </p>
                <p>
                  {formatLength(it.width_mm, shop.units)} × {formatLength(it.height_mm, shop.units)}
                </p>
                {it.materials.map((m, j) => (
                  <p key={j} className="text-muted">
                    {m.name} ({COVERAGE_LABELS[m.coverage].toLowerCase()}){m.colour_code ? `: ${m.colour_code}` : ""}
                  </p>
                ))}
                {it.fixing ? <p className="text-muted">Fixing: {it.fixing}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {currentComments.length > 0 ? (
        <section aria-labelledby="your-h" className="card flex flex-col gap-2">
          <h2 id="your-h" className="font-heading text-lg font-bold">
            Changes you asked for
          </h2>
          <ol className="flex flex-col gap-2">
            {currentComments.map((c, i) => (
              <li key={i}>
                <span className="font-semibold">{i + 1}.</span> {c.comment}
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {earlierComments.length > 0 ? (
        <section aria-labelledby="earlier-h" className="card flex flex-col gap-2">
          <h2 id="earlier-h" className="font-heading text-lg font-bold">
            Changes asked for on earlier revisions
          </h2>
          <ul className="flex flex-col gap-2">
            {earlierComments.map((c, i) => (
              <li key={i}>
                <span className="font-semibold">Rev {c.revision}:</span> {c.comment}{" "}
                <span className="text-sm text-muted" suppressHydrationWarning>
                  ({c.name ? `${c.name}, ` : ""}
                  {when(c.at)})
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="text-sm text-muted">{shop.disclaimer}</p>

      {open ? (
        <section aria-labelledby="answer-h" className="card flex flex-col gap-4 border-2 border-accent">
          <div className="flex items-center gap-1.5">
            <h2 id="answer-h" className="font-heading text-xl font-bold">
              {mode === "approve" ? "Approve this proof" : "Ask for changes"}
            </h2>
            {mode === "approve" ? (
              <HelpTip essential label="approving">
                {car
                  ? "Approving is final for this version: we'll print and wrap your vehicle exactly as shown. Not quite right? Ask for changes instead."
                  : "Approving is final for this version: we'll make your sign exactly as shown. Not quite right? Ask for changes instead."}
              </HelpTip>
            ) : null}
          </div>
          {mode === "approve" || pins.length === 0 ? <RequiredLegend /> : null}
          {error ? (
            <p role="alert" className="font-semibold text-danger">
              {error.message}
            </p>
          ) : null}

          {mode === "approve" ? (
            <>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="approver-name" className="font-semibold">
                  Your full name
                  <Star />
                </label>
                <input
                  id="approver-name"
                  className="field"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={error?.field === "name"}
                />
              </div>
              <label className="flex min-h-11 items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1 size-6 shrink-0 accent-accent"
                  checked={agree}
                  required
                  onChange={(e) => setAgree(e.target.checked)}
                  aria-invalid={error?.field === "agree"}
                />
                <span>I&apos;ve checked the spelling, sizes and colours, and I approve Rev {proof.revision} for production.
                  <Star />
                </span>
              </label>
              <button type="button" className="btn-primary min-h-12 text-lg" disabled={pending} onClick={submitApproval}>
                {pending ? "Saving…" : `Approve Rev ${proof.revision}`}
              </button>
              <button type="button" className="btn-secondary" onClick={() => { setMode("changes"); setError(null); }}>
                Something&apos;s not right: ask for changes
              </button>
            </>
          ) : (
            <>
              {pins.length > 0 ? (
                <ol className="flex flex-col gap-3">
                  {pins.map((p, i) => (
                    <li key={i} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label htmlFor={`pin-${i}`} className="font-semibold">
                          Pin {i + 1}
                        </label>
                        <button
                          type="button"
                          className="link min-h-11 px-2 text-sm"
                          onClick={() => setPins((all) => all.filter((_, j) => j !== i))}
                        >
                          Remove pin {i + 1}
                        </button>
                      </div>
                      <textarea
                        id={`pin-${i}`}
                        className="field min-h-20"
                        value={p.text}
                        onChange={(e) => setPins((all) => all.map((q, j) => (j === i ? { ...q, text: e.target.value } : q)))}
                        placeholder="What should change here?"
                      />
                    </li>
                  ))}
                </ol>
              ) : null}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="general-comment" className="font-semibold">
                  {pins.length ? "Anything else?" : "What would you like changed?"}
                  {pins.length ? null : <Star />}
                </label>
                <textarea
                  id="general-comment"
                  className="field min-h-24"
                  value={general}
                  onChange={(e) => setGeneral(e.target.value)}
                  required={pins.length === 0}
                  aria-invalid={error?.field === "comments"}
                  aria-describedby={pins.length ? undefined : "general-comment-hint"}
                />
                {pins.length ? null : (
                  <p id="general-comment-hint" className="text-sm text-muted">
                    Or tap the picture above to put a pin on the exact spot.
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="changes-name" className="font-semibold">
                  Your name (optional)
                </label>
                <input id="changes-name" className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <button type="button" className="btn-primary min-h-12 text-lg" disabled={pending} onClick={submitChanges}>
                {pending ? "Sending…" : "Send changes"}
              </button>
              <button type="button" className="btn-secondary" onClick={() => { setMode("approve"); setError(null); }}>
                Back to approving
              </button>
            </>
          )}
        </section>
      ) : null}

      <p className="text-center text-sm text-muted" suppressHydrationWarning>This private link works until {when(data.expiresAt)}.</p>
    </div>
  );
}

function StatusBanner({ data }: { data: ApprovalData }) {
  const { proof, approval } = data;
  if (proof.status === "approved") {
    return (
      <p role="status" suppressHydrationWarning className="rounded-lg border-2 border-green-700 bg-green-50 px-4 py-3 font-semibold text-green-900">
        ✓ Approved{approval ? ` by ${approval.name} on ${when(approval.at)}` : ""}. Thank you! This revision is now locked.
      </p>
    );
  }
  if (proof.status === "changes_requested") {
    return (
      <p role="status" className="rounded-lg border border-line bg-white px-4 py-3 font-semibold">
        Thanks, your changes have been sent. We&apos;ll send you a new revision.
      </p>
    );
  }
  if (proof.status === "superseded") {
    return (
      <p role="status" className="rounded-lg border border-line bg-white px-4 py-3 font-semibold">
        A newer revision has replaced this one. Ask the sign shop for the latest link.
      </p>
    );
  }
  return (
    <div className="rounded-lg bg-white px-4 py-3">
      <p className="font-semibold">Please check this proof of your {data.job.vehicle !== null ? "vehicle wrap" : "sign"}. Approve it below, or tap &ldquo;Something&apos;s not right: ask for changes&rdquo; and then tap the picture to mark what you want changed.</p>
      <p className="mt-1 text-muted">Check the spelling, phone numbers, sizes and colours carefully.</p>
    </div>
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

function PinMark({ x, y, label, muted }: { x: number; y: number; label: string; muted?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-sm font-bold shadow ${muted ? "bg-stone-600 text-white" : "bg-accent text-on-accent"}`}
      style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
    >
      {label}
    </span>
  );
}
