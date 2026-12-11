"use client";

import { MessageSquareText } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useActionState, useRef, useState, useTransition } from "react";
import { Field, FormMessage, SubmitButton, type FormState } from "@/components/form";
import { HelpTip, HintBar, RequiredLegend } from "@/components/help";
import { fromMm, formatLength, type Units } from "@/lib/calc/units";
import { createClient } from "@/lib/supabase/client";
import {
  ACCEPT_ATTRIBUTE,
  AI_NOT_PDF_MESSAGE,
  checkArtworkFile,
  looksLikePdf,
} from "@/lib/proofs/artwork-file";
import { downloadBlob, fetchBytes, inspectArtwork, svgToPng, toPngOrJpg } from "@/lib/proofs/browser";
import { dpiWarning, effectiveDpi } from "@/lib/proofs/dpi";
import { buildProofPdf, type EmbeddableArtwork, type MockupPlacement } from "@/lib/proofs/pdf";
import { COVERAGES, COVERAGE_LABELS } from "@/lib/proofs/schema";
import { proofSmsBody, smsHref } from "@/lib/proofs/sms-link";
import { buildTitleBlock } from "@/lib/proofs/title-block";
import {
  addMaterial,
  createProof,
  deleteDraftProof,
  deleteMaterial,
  deleteSignItem,
  saveArtwork,
  saveMockup,
  savePlacement,
  savePdfPath,
  saveSignItem,
  saveSize,
} from "../actions";
import { sendProofToCustomer, turnOffLink } from "../approval-actions";
import type { BuilderData, BuilderItem } from "./types";

const DrawingView = dynamic(() => import("./drawing-view"), {
  ssr: false,
  loading: () => <div className="h-72 rounded-lg border border-line bg-white" />,
});
const MockupEditor = dynamic(() => import("./mockup-editor"), {
  ssr: false,
  loading: () => <div className="h-72 rounded-lg border border-line bg-stone-200" />,
});

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  sent: "Sent to customer",
  changes_requested: "Changes requested",
  approved: "Approved",
  superseded: "Replaced by a newer revision",
};

const STATUS_TIPS: Record<string, string> = {
  draft: "Not sent yet. You can still change anything.",
  sent: "The customer has the link. It's locked now; start the next revision for any changes.",
  changes_requested: "The customer wants changes. Start the next revision to make them.",
  approved: "The customer approved it. It's locked so there's a fixed record of what they signed off.",
  superseded: "A newer revision took over. This one's customer link no longer works.",
};

function Section({ title, children, id, help }: { title: string; children: React.ReactNode; id: string; help?: React.ReactNode }) {
  const heading = (
    <h2 id={id} className="font-heading text-xl font-bold">
      {title}
    </h2>
  );
  return (
    <section aria-labelledby={id} className="card flex flex-col gap-4">
      {help ? (
        <div className="flex items-center gap-1.5">
          {heading}
          <HelpTip label={title.replace(/^\d+\.\s*/, "").replace(/\s*\(optional\)$/, "")}>{help}</HelpTip>
        </div>
      ) : (
        heading
      )}
      {children}
    </section>
  );
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}

export function ProofBuilder({ data }: { data: BuilderData }) {
  const router = useRouter();
  const { proof, shop, job, urls, canEdit } = data;
  const units = shop.units;
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const hasArtwork = Boolean(urls.artwork && proof.artworkKind);
  const hasSize = Boolean(proof.widthMm && proof.heightMm);
  const dpi =
    proof.pxWidth && proof.pxHeight && proof.widthMm && proof.heightMm
      ? effectiveDpi({ widthPx: proof.pxWidth, heightPx: proof.pxHeight }, { widthMm: proof.widthMm, heightMm: proof.heightMm })
      : null;
  const warning = dpiWarning(dpi);
  const aspect =
    proof.widthMm && proof.heightMm
      ? proof.widthMm / proof.heightMm
      : proof.pxWidth && proof.pxHeight
        ? proof.pxWidth / proof.pxHeight
        : 1;

  async function upload(file: File, name: string, contentType: string) {
    const supabase = createClient();
    const path = `${shop.id}/${job.id}/${proof.id}/${Date.now()}-${name}`;
    const { error: upErr } = await supabase.storage.from("artwork").upload(path, file, { contentType, upsert: false });
    if (upErr) {
      throw new Error(
        /maximum allowed size|too large|413/i.test(upErr.message)
          ? "That file is bigger than your Supabase plan allows (50 MB on the free plan). Save a smaller copy."
          : `Upload failed: ${upErr.message}`,
      );
    }
    return path;
  }

  async function onArtwork(file: File) {
    setError(null);
    const check = checkArtworkFile(file);
    if (!check.ok) {
      setError(check.message);
      return;
    }
    if (file.name.toLowerCase().endsWith(".ai") && !looksLikePdf(new Uint8Array(await file.slice(0, 4).arrayBuffer()))) {
      setError(AI_NOT_PDF_MESSAGE);
      return;
    }
    setBusy("Uploading artwork…");
    try {
      const info = await inspectArtwork(file, check.kind);
      const safeName = file.name.replace(/[^\w.\-]+/g, "_");
      const path = await upload(file, safeName, file.type || "application/octet-stream");
      const previewPath = info.preview
        ? await upload(new File([info.preview], "preview.png"), "preview.png", "image/png")
        : null;
      const result = await saveArtwork(job.id, proof.id, {
        path,
        name: file.name,
        kind: check.kind,
        pxWidth: info.pxWidth,
        pxHeight: info.pxHeight,
        previewPath,
        suggestedWidthMm: info.suggestedMm?.widthMm ?? null,
        suggestedHeightMm: info.suggestedMm?.heightMm ?? null,
      });
      if (!result.ok) throw new Error(result.message);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong with that file.");
    } finally {
      setBusy(null);
    }
  }

  /** Builds the proof PDF in the browser. */
  async function buildPdf(): Promise<Uint8Array> {
    if (!urls.artwork || !proof.artworkKind || !proof.widthMm || !proof.heightMm) {
      throw new Error("Add the artwork and its size first.");
    }
    let artwork: EmbeddableArtwork;
    const bytes = await fetchBytes(urls.artwork);
    if (proof.artworkKind === "svg") {
      // PDFs can't hold SVG directly, so draw it at about 150 dpi at full size (capped).
      const px = Math.min(8000, Math.round((proof.widthMm / 25.4) * 150));
      const png = await svgToPng(new TextDecoder().decode(bytes), px);
      artwork = { kind: "png", bytes: await png.arrayBuffer() };
    } else {
      artwork = proof.artworkKind === "pdf" ? { kind: "pdf", bytes } : { kind: "png", bytes: await toPngOrJpg(bytes) };
    }
    const mockup =
      urls.mockupPhoto && proof.placement
        ? {
            photo: { kind: "jpg" as const, bytes: await toPngOrJpg(await fetchBytes(urls.mockupPhoto)) },
            placement: proof.placement,
          }
        : null;
    const logo = urls.logo && urls.logoKind ? { kind: urls.logoKind, bytes: await toPngOrJpg(await fetchBytes(urls.logo)) } : null;

    const titleBlock = buildTitleBlock({
      shop: { name: shop.name, address: shop.address, units },
      job: { jobNumber: job.number, title: job.title },
      customer: { name: job.customer, contactName: job.customerContact, phone: job.customerPhone },
      preparedBy: data.preparedBy,
      site: job.site ? { address: job.site } : null,
      proof: { revision: proof.revision, date: new Date(), disclaimer: shop.disclaimer },
      items: data.items.map((i) => ({
        name: i.name,
        widthMm: i.width_mm,
        heightMm: i.height_mm,
        qty: i.qty,
        fixing: i.fixing,
        materials: i.materials.map((m) => ({ name: m.material_name, coverage: m.coverage, colourCode: m.colour_code })),
      })),
    });
    return buildProofPdf({
      artwork,
      artworkSizeMm: { widthMm: proof.widthMm, heightMm: proof.heightMm },
      mockup,
      logo,
      titleBlock,
      jobTitle: job.title,
    });
  }

  /** Keeps a copy of the PDF with the proof (only while it's still a draft). */
  async function storePdf(pdf: Uint8Array) {
    const path = await upload(new File([pdf as BlobPart], "proof.pdf"), `${job.number}-Rev${proof.revision}.pdf`, "application/pdf");
    const r = await savePdfPath(job.id, proof.id, path);
    if (!r.ok) throw new Error(r.message);
  }

  async function onExport() {
    setError(null);
    setBusy("Making the PDF…");
    try {
      const pdf = await buildPdf();
      downloadBlob(pdf, `${job.number} Rev ${proof.revision}.pdf`);
      if (canEdit) {
        await storePdf(pdf);
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "The PDF couldn't be made.");
    } finally {
      setBusy(null);
    }
  }

  async function onSend(input: { email: string; emailIt: boolean }) {
    setError(null);
    try {
      if (canEdit) {
        // The customer gets the PDF too, made from exactly what's on screen now.
        setBusy("Making the PDF…");
        await storePdf(await buildPdf());
      }
      setBusy(input.emailIt ? "Sending…" : "Making the link…");
      const r = await sendProofToCustomer(job.id, proof.id, input);
      if (!r.ok) throw new Error(r.message);
      router.refresh();
      return r;
    } catch (e) {
      setError(e instanceof Error ? e.message : "The proof couldn't be sent.");
      return null;
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <HintBar
        id="proof-builder"
        next={canEdit ? "Upload the artwork → set its real size → add the signs → Create PDF to check it → Send to the customer." : undefined}
      >
        A proof is the drawing your customer checks and approves before you make the sign.
      </HintBar>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="font-heading font-bold text-accent">{job.number}</p>
          <div className="flex items-center gap-1.5">
            <h1 className="page-title">
              Proof Rev {proof.revision}
            </h1>
            <HelpTip label={`Rev ${proof.revision}`}>
              Revisions are lettered A, B, C… Rev A is the first. Each round of changes gets the next letter, copied from the last one.
            </HelpTip>
          </div>
          <p className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-stone-200 px-3 py-1 text-sm font-semibold dark:bg-stone-700">
              {STATUS_LABELS[proof.status] ?? proof.status}
            </span>
            {STATUS_TIPS[proof.status] ? <HelpTip label={`"${STATUS_LABELS[proof.status]}"`}>{STATUS_TIPS[proof.status]}</HelpTip> : null}
            {proof.locked ? (
              <>
                <span className="ml-2 text-sm font-semibold text-muted">🔒 Locked</span>
                <HelpTip label="Locked">
                  Approved revisions can never be changed, so there&apos;s a fixed record of what the customer signed off. Start the next revision instead.
                </HelpTip>
              </>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-primary" disabled={!hasArtwork || !hasSize || busy !== null} onClick={onExport}>
            Create PDF
          </button>
          <HelpTip label="Create PDF">
            Downloads the A3 proof sheet to check or print. Sending to the customer makes the PDF for them too.
          </HelpTip>
          {urls.pdf ? (
            <a href={urls.pdf} className="btn-secondary" target="_blank" rel="noreferrer">
              Last PDF
            </a>
          ) : null}
          {!canEdit && data.latestRevision === proof.revision && proof.status !== "draft" ? (
            <form action={createProof.bind(null, job.id)}>
              <button type="submit" className="btn-secondary">
                Start next revision
              </button>
            </form>
          ) : null}
          {!canEdit && data.latestRevision === proof.revision && proof.status !== "draft" ? (
            <HelpTip label="Start next revision">
              Copies this revision into a new editable one with the next letter, so you only change what&apos;s needed.
            </HelpTip>
          ) : null}
          {canEdit && proof.status === "draft" ? (
            <form
              action={deleteDraftProof.bind(null, job.id, proof.id)}
              onSubmit={(e) => {
                if (!window.confirm(`Delete draft Rev ${proof.revision}? This can't be undone.`)) e.preventDefault();
              }}
            >
              <button type="submit" className="btn-secondary">
                Delete draft
              </button>
            </form>
          ) : null}
        </div>
      </div>

      {!hasArtwork || !hasSize ? (
        <p className="text-sm text-muted">Create PDF works once the artwork and its real size are in.</p>
      ) : null}
      {proof.locked ? (
        <p className="rounded-lg border border-line bg-surface px-4 py-3">
          Rev {proof.revision} was approved and is locked forever. To change anything, start the next revision.
        </p>
      ) : null}
      {busy ? (
        <p role="status" className="rounded-lg border border-accent bg-orange-50 px-4 py-3 font-semibold dark:bg-orange-950">
          {busy}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-lg border border-danger bg-surface px-4 py-3 font-semibold text-danger">
          {error}
        </p>
      ) : null}

      <Section
        title="1. Artwork"
        id="artwork-h"
        help="The design file. PDF, AI (saved PDF-compatible) or SVG stays sharp at any size. CorelDRAW: export as PDF or SVG first."
      >
        {hasArtwork ? (
          <p>
            <span className="font-semibold">{proof.artworkName}</span>{" "}
            <span className="text-muted">({proof.artworkKind?.toUpperCase()})</span>
          </p>
        ) : (
          <p className="text-muted">
            No artwork yet. Upload the design: PDF, AI (saved PDF-compatible), SVG, PNG or JPG, up to 100 MB. CorelDRAW: export as PDF or SVG first.
          </p>
        )}
        {canEdit ? <ArtworkPicker onFile={onArtwork} disabled={busy !== null} replace={hasArtwork} /> : null}
      </Section>

      {hasArtwork ? (
        <Section
          title="2. Real size"
          id="size-h"
          help="The finished size of the sign on the wall, not the file's size. It sets the scale drawing and the materials."
        >
          {canEdit ? (
            <SizeForm data={data} aspect={aspect} />
          ) : hasSize ? (
            <p className="font-semibold">
              {formatLength(proof.widthMm!, units)} × {formatLength(proof.heightMm!, units)}
            </p>
          ) : null}
          {warning ? (
            <div className="flex items-start gap-1.5">
              <p role="alert" className="flex-1 rounded-lg border border-danger bg-surface px-3 py-2 font-semibold text-danger">
                ⚠ {warning}
              </p>
              <HelpTip label="dpi">
                dpi = dots per inch. Under 72 at full size prints blurry, so ask the customer for a bigger or vector file.
              </HelpTip>
            </div>
          ) : dpi ? (
            <div className="flex items-center gap-1.5">
              <p className="text-sm text-muted">Artwork resolution at full size: {Math.floor(dpi)} dpi.</p>
              <HelpTip label="dpi">Dots per inch at full size. Higher is sharper; 100+ is fine for big signs seen from a distance.</HelpTip>
            </div>
          ) : null}
          {hasSize ? (
            <>
              <DrawingView imageUrl={urls.preview} widthMm={proof.widthMm!} heightMm={proof.heightMm!} units={units} />
              <div className="flex items-center gap-1.5">
                <p className="text-sm text-muted">The drawing is to scale (scale bar bottom left).</p>
                <HelpTip label="the scale">Scale 1:20 means 1 mm on the printed proof is 20 mm on the real sign.</HelpTip>
              </div>
            </>
          ) : null}
        </Section>
      ) : null}

      {hasSize ? (
        <Section title="3. Signs and materials" id="items-h">
          <p className="text-sm text-muted">
            List each sign and what it&apos;s made of. These go in the title block. The first sign follows the artwork size above.
          </p>
          {data.items.length === 0 ? (
            <p className="text-muted">No signs yet.{canEdit ? " Press \"Add another sign\" to list the first one." : ""}</p>
          ) : null}
          {data.items.map((item) => (
            <ItemCard key={item.id} item={item} data={data} />
          ))}
          {canEdit ? <NewItemForm data={data} /> : null}
        </Section>
      ) : null}

      {hasSize ? (
        <MockupSection data={data} aspect={aspect} upload={upload} setError={setError} startTransition={startTransition} />
      ) : null}

      {hasArtwork && hasSize && data.canSend ? <SendSection data={data} busy={busy !== null} onSend={onSend} /> : null}
    </div>
  );
}

function ArtworkPicker({ onFile, disabled, replace }: { onFile: (f: File) => void; disabled: boolean; replace: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div>
      <label htmlFor="artwork-file" className="btn-secondary cursor-pointer">
        {replace ? "Replace artwork" : "Choose artwork file"}
      </label>
      <input
        ref={input}
        id="artwork-file"
        type="file"
        accept={ACCEPT_ATTRIBUTE + ",.cdr"}
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          if (input.current) input.current.value = "";
        }}
      />
    </div>
  );
}

function tidyInit(n: number, units: string) {
  return String(units === "mm" ? Math.round(n * 10) / 10 : Math.round(n * 100) / 100);
}

function SizeForm({ data, aspect }: { data: BuilderData; aspect: number }) {
  const { proof, job, shop } = data;
  const units = shop.units;
  const [state, action] = useActionState<FormState, FormData>(saveSize.bind(null, job.id, proof.id), {});
  const [lock, setLock] = useState(true);
  const [w, setW] = useState(proof.widthMm ? tidyInit(fromMm(proof.widthMm, units), units) : "");
  const [h, setH] = useState(proof.heightMm ? tidyInit(fromMm(proof.heightMm, units), units) : "");
  const unitLabel = units === "mm" ? "mm" : "inches";
  // Whole tenths of a mm (or hundredths of an inch) are plenty for signs.
  const tidy = (n: number) => String(units === "mm" ? Math.round(n * 10) / 10 : Math.round(n * 100) / 100);

  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <RequiredLegend />
      <FormMessage state={state} />
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field name="width" label={`Width (${unitLabel})`} state={state} inputMode="decimal" required>
          <input
            id="f-width"
            name="width"
            inputMode="decimal"
            className="field"
            value={w}
            onChange={(e) => {
              setW(e.target.value);
              const n = Number(e.target.value);
              if (lock && n > 0) setH(tidy(n / aspect));
            }}
          />
        </Field>
        <Field name="height" label={`Height (${unitLabel})`} state={state} inputMode="decimal" required>
          <input
            id="f-height"
            name="height"
            inputMode="decimal"
            className="field"
            value={h}
            onChange={(e) => {
              setH(e.target.value);
              const n = Number(e.target.value);
              if (lock && n > 0) setW(tidy(n * aspect));
            }}
          />
        </Field>
        <SubmitButton>Save size</SubmitButton>
      </div>
      <div className="flex items-center gap-1.5">
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} className="size-5 accent-accent" />
          Keep the artwork&apos;s shape (change one side, the other follows)
        </label>
        <HelpTip label="Keep the artwork's shape">
          Stops the artwork getting stretched. Untick it only if the sign really is a different shape to the file.
        </HelpTip>
      </div>
    </form>
  );
}

function ItemCard({ item, data }: { item: BuilderItem; data: BuilderData }) {
  const { job, proof, shop, canEdit } = data;
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-line p-3">
      {editing && canEdit ? (
        <ItemForm data={data} item={item} onDone={() => setEditing(false)} />
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-semibold">
              {item.name} <span className="text-muted">× {item.qty}</span>
            </p>
            <p className="tabular-nums">{formatSize(item.width_mm, item.height_mm, shop.units)}</p>
            {item.fixing ? <p className="text-sm text-muted">Fixing: {item.fixing}</p> : null}
          </div>
          {canEdit ? (
            <div className="flex gap-2">
              <button type="button" className="btn-secondary" onClick={() => setEditing(true)}>
                Edit
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={pending}
                onClick={() => {
                  if (!window.confirm(`Remove ${item.name} from this proof?`)) return;
                  startTransition(async () => {
                    await deleteSignItem(job.id, proof.id, item.id);
                    router.refresh();
                  });
                }}
              >
                Remove
              </button>
            </div>
          ) : null}
        </div>
      )}
      <ul className="flex flex-col gap-1">
        {item.materials.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-2 rounded bg-stone-100 px-2 py-1 dark:bg-stone-800">
            <span>
              {m.material_name} <span className="text-muted">({COVERAGE_LABELS[m.coverage].toLowerCase()}{m.coverage_pct ? `, ${m.coverage_pct}%` : ""})</span>
              {m.colour_code ? <span className="font-semibold">: {m.colour_code}</span> : null}
              {canEdit && !m.product_id && data.products.length > 0 ? (
                <span className="block text-xs text-muted">Not from your product list, so it won&apos;t be counted for ordering.</span>
              ) : null}
            </span>
            {canEdit ? (
              <button
                type="button"
                className="btn-secondary min-h-9 px-2 text-sm"
                aria-label={`Remove ${m.material_name}`}
                onClick={() =>
                  startTransition(async () => {
                    await deleteMaterial(job.id, proof.id, m.id);
                    router.refresh();
                  })
                }
              >
                ✕
              </button>
            ) : null}
          </li>
        ))}
        {item.materials.length === 0 ? (
          <li className="text-sm text-muted">No materials yet.{canEdit ? " Add what the face, lettering and backing are made of." : ""}</li>
        ) : null}
      </ul>
      {canEdit ? <MaterialForm data={data} itemId={item.id} /> : null}
    </div>
  );
}

function ItemForm({ data, item, onDone }: { data: BuilderData; item?: BuilderItem; onDone?: () => void }) {
  const { job, proof, shop } = data;
  const [state, action] = useActionState<FormState, FormData>(async (prev, form) => {
    const result = await saveSignItem(job.id, proof.id, item?.id ?? null, prev, form);
    if (result.ok) onDone?.();
    return result;
  }, {});
  const u = shop.units === "mm" ? "mm" : "in";
  const px = `item-${item?.id ?? "new"}`;
  return (
    <form action={action} className="flex flex-col gap-3" noValidate key={item ? item.id : state.message}>
      <RequiredLegend />
      <FormMessage state={state} />
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_80px]">
        <Field idPrefix={px} name="name" label="Sign name" required state={state} defaultValue={item?.name ?? ""} />
        <Field idPrefix={px} name="width" label={`Width (${u})`} required inputMode="decimal" state={state} defaultValue={item ? round(fromMm(item.width_mm, shop.units)) : ""} />
        <Field idPrefix={px} name="height" label={`Height (${u})`} required inputMode="decimal" state={state} defaultValue={item ? round(fromMm(item.height_mm, shop.units)) : ""} />
        <Field idPrefix={px} name="qty" label="Qty" required inputMode="numeric" state={state} defaultValue={item?.qty ?? 1} />
      </div>
      <Field idPrefix={px} name="fixing" label="Fixing" state={state} defaultValue={item?.fixing ?? ""} hint="e.g. Rivnuts to fascia, VHB tape, stand-offs" help="How it attaches on site. Prints on the proof and the job sheet." />
      <div className="flex gap-2">
        <SubmitButton>{item ? "Save sign" : "Add sign"}</SubmitButton>
        {onDone ? (
          <button type="button" className="btn-secondary" onClick={onDone}>
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}

function NewItemForm({ data }: { data: BuilderData }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <div className="rounded-lg border border-dashed border-line p-3">
      <ItemForm data={data} onDone={() => setOpen(false)} />
    </div>
  ) : (
    <button type="button" className="btn-secondary self-start" onClick={() => setOpen(true)}>
      Add another sign
    </button>
  );
}

function MaterialForm({ data, itemId }: { data: BuilderData; itemId: string }) {
  const { job, proof } = data;
  const [open, setOpen] = useState(false);
  const px = `mat-${itemId}`;
  const nameRef = useRef<HTMLInputElement>(null);
  const [state, action] = useActionState<FormState, FormData>(addMaterial.bind(null, job.id, proof.id, itemId), {});
  if (!open) {
    return (
      <button type="button" className="btn-secondary self-start" onClick={() => setOpen(true)}>
        Add a material
      </button>
    );
  }
  return (
    <form action={action} aria-label="New material" className="flex flex-col gap-3 rounded-lg border border-dashed border-line p-3" noValidate key={state.ok ? state.message : "m"}>
      {data.products.length === 0 ? <RequiredLegend /> : null}
      <FormMessage state={state} />
      {data.products.length > 0 ? (
        <Field
          idPrefix={px}
          name="product_id"
          label="From your product list"
          state={state}
          hint="Linked materials get worked out and ordered for you"
          help="Picking from the list fills in the name and counts it for ordering. Typed materials only print on the proof."
        >
          <select
            id={`${px}-product_id`}
            name="product_id"
            className="field"
            defaultValue={state.values?.product_id ?? ""}
            onChange={(e) => {
              const p = data.products.find((x) => x.id === e.target.value);
              if (p && nameRef.current) nameRef.current.value = p.name;
            }}
          >
            <option value="">Not on the list (type it below)</option>
            {[...new Set(data.products.map((p) => p.category))].map((cat) => (
              <optgroup key={cat} label={cat}>
                {data.products
                  .filter((p) => p.category === cat)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </Field>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field idPrefix={px} name="material_name" label="Material" required={data.products.length === 0} state={state} hint={data.products.length > 0 ? "Type a name, or pick one from your product list" : "e.g. ACM 3 mm white, Cast vinyl"} ref={nameRef} />
        <Field idPrefix={px} name="colour_code" label="Colour code" state={state} hint="e.g. Oracal 951-031" help="The maker's colour number, so the right film gets used." />
        <Field
          idPrefix={px}
          name="coverage"
          label="Covers"
          state={state}
          help="Full face = the whole sign. Lettering = cut vinyl. Backing = the substrate, e.g. ACM. Frame = edge or frame."
        >
          <select id={`${px}-coverage`} name="coverage" className="field" defaultValue={state.values?.coverage ?? "full_face"}>
            {COVERAGES.map((c) => (
              <option key={c} value={c}>
                {COVERAGE_LABELS[c]}
              </option>
            ))}
          </select>
        </Field>
        <Field
          idPrefix={px}
          name="coverage_pct"
          label="Coverage % (cut lettering)"
          inputMode="decimal"
          state={state}
          hint="Rough share of the sign face the lettering covers"
          help="Roughly how much of the sign face the letters cover, e.g. 30. Used to work out how much vinyl to buy."
        />
      </div>
      <div className="flex gap-2">
        <SubmitButton>Add material</SubmitButton>
        <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
          Done
        </button>
      </div>
    </form>
  );
}

function MockupSection({
  data,
  aspect,
  upload,
  setError,
  startTransition,
}: {
  data: BuilderData;
  aspect: number;
  upload: (file: File, name: string, type: string) => Promise<string>;
  setError: (s: string | null) => void;
  startTransition: (fn: () => Promise<void>) => void;
}) {
  const { job, proof, urls, canEdit } = data;
  const router = useRouter();
  const [placement, setPlacement] = useState<MockupPlacement>(
    proof.placement ?? { x: 0.25, y: 0.3, width: 0.5, rotation: 0 },
  );
  const [saved, setSaved] = useState(true);
  const [uploading, setUploading] = useState(false);

  async function onPhoto(file: File) {
    setError(null);
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["jpg", "jpeg", "png"].includes(ext ?? "")) {
      setError("Site photos need to be JPG or PNG. On iPhone, set the camera to 'Most Compatible' or share the photo as JPG.");
      return;
    }
    setUploading(true);
    try {
      const path = await upload(file, `site-photo.${ext === "png" ? "png" : "jpg"}`, file.type || "image/jpeg");
      const r = await saveMockup(job.id, proof.id, path, placement);
      if (!r.ok) throw new Error(r.message);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <Section
      title="4. Mock-up on a site photo (optional)"
      id="mockup-h"
      help="A picture of the sign on the building so the customer can imagine it. It isn't to scale."
    >
      {urls.mockupPhoto ? (
        <>
          {canEdit ? <p className="text-sm text-muted">Drag the artwork into place. Use the corners to resize and the top handle to rotate.</p> : null}
          <MockupEditor
            photoUrl={urls.mockupPhoto}
            artworkUrl={urls.preview}
            aspect={aspect}
            placement={placement}
            readOnly={!canEdit}
            onChange={(p) => {
              setPlacement(p);
              setSaved(false);
            }}
          />
          {canEdit ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary"
                disabled={saved}
                onClick={() =>
                  startTransition(async () => {
                    const r = await savePlacement(job.id, proof.id, placement);
                    if (r.ok) setSaved(true);
                    else setError(r.message);
                    router.refresh();
                  })
                }
              >
                {saved ? "Position saved" : "Save position"}
              </button>
              <PhotoPicker onFile={onPhoto} label="Change photo" disabled={uploading} />
            </div>
          ) : null}
        </>
      ) : canEdit ? (
        <>
          <p className="text-muted">
            Add a photo of the site (JPG or PNG, taken straight on) and place the artwork on it so the customer can picture it.
          </p>
          <PhotoPicker onFile={onPhoto} label={uploading ? "Uploading…" : "Choose site photo"} disabled={uploading} />
        </>
      ) : (
        <p className="text-muted">No mock-up for this revision.</p>
      )}
    </Section>
  );
}

function PhotoPicker({ onFile, label, disabled }: { onFile: (f: File) => void; label: string; disabled: boolean }) {
  return (
    <div>
      <label htmlFor="site-photo" className="btn-secondary cursor-pointer">
        {label}
      </label>
      <input
        id="site-photo"
        type="file"
        accept="image/jpeg,image/png"
        capture="environment"
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function SendSection({
  data,
  busy,
  onSend,
}: {
  data: BuilderData;
  busy: boolean;
  onSend: (input: { email: string; emailIt: boolean }) => Promise<{ url: string; emailed: boolean; emailNote: string | null } | null>;
}) {
  const { proof, job, links } = data;
  const router = useRouter();
  const [email, setEmail] = useState(data.customerEmail ?? "");
  const [emailIt, setEmailIt] = useState(data.emailReady && Boolean(data.customerEmail));
  const [result, setResult] = useState<{ url: string; emailed: boolean; emailNote: string | null } | null>(null);
  const [copied, setCopied] = useState(false);
  const canSendNow = proof.status === "draft" || proof.status === "sent";
  const now = new Date();

  return (
    <Section
      title="5. Send to the customer"
      id="send-h"
      help="Makes a private link (and the PDF) for the customer to approve on their phone. Create PDF is just for you to check or print."
    >
      {canSendNow ? (
        <>
          <p className="text-muted">
            {proof.status === "draft"
              ? "This makes a private link where the customer can view the proof on their phone and approve it or ask for changes. Once sent, this revision can't be edited."
              : "Need another link (for example, the old one was lost)? Make a new one here."}
          </p>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <label htmlFor="send-email" className="font-semibold">
                  Customer email
                </label>
                <HelpTip label="Customer email">Filled in from the customer. Change it if someone else signs off.</HelpTip>
              </div>
              <input
                id="send-email"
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
              {!data.emailReady ? <span className="text-sm text-muted">(email isn&apos;t set up yet, so copy the link instead)</span> : null}
            </label>
            <button
              type="button"
              className="btn-primary self-start"
              disabled={busy}
              onClick={async () => {
                setCopied(false);
                const r = await onSend({ email, emailIt });
                if (r) setResult(r);
              }}
            >
              {proof.status === "draft" ? (emailIt ? "Send to customer" : "Make the customer link") : "Make a new link"}
            </button>
          </div>
        </>
      ) : (
        <p className="text-muted">
          {proof.status === "approved"
            ? "This revision is approved."
            : proof.status === "changes_requested"
              ? "The customer asked for changes. Start the next revision to make them."
              : "A newer revision has replaced this one."}
        </p>
      )}

      {result ? (
        <div className="flex flex-col gap-2 rounded-lg border border-accent bg-orange-50 p-3 dark:bg-orange-950" role="status">
          <p className="font-semibold">
            {result.emailed ? "Emailed to the customer. " : ""}Here is the customer&apos;s link. It is only shown once, so copy it now.
          </p>
          <p className="text-sm text-muted">Lost it later? Make a new link here.</p>
          {result.emailNote ? <p className="text-danger">{result.emailNote}</p> : null}
          <input aria-label="Customer link" readOnly value={result.url} className="field font-mono text-sm" onFocus={(e) => e.target.select()} />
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
              href={smsHref(job.customerPhone, proofSmsBody({ contactName: job.customerContact, jobTitle: job.title, link: result.url, shopName: data.shop.name }))}
            >
              <MessageSquareText aria-hidden size={18} />
              Text it
            </a>
            {typeof navigator !== "undefined" && "share" in navigator ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() =>
                  navigator.share({ title: `${job.number} Rev ${proof.revision}`, text: "Here's your sign proof to check:", url: result.url }).catch(() => {})
                }
              >
                Share…
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {links.length > 0 ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1.5">
            <h3 className="font-semibold">Links for Rev {proof.revision}</h3>
            <HelpTip label="customer links">
              Links stop working after the days set in Settings. Turn one off if it went to the wrong person.
            </HelpTip>
          </div>
          <ul className="flex flex-col gap-2">
            {links.map((l) => {
              const state = l.revoked ? "Turned off" : new Date(l.expiresAt) <= now ? "Expired" : "Working";
              return (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2">
                  <span>
                    Made {formatWhen(l.createdAt)}
                    {l.emailedTo ? `, emailed to ${l.emailedTo}` : ""}.{" "}
                    <span className="text-muted">
                      {state}
                      {state === "Working" ? ` until ${formatWhen(l.expiresAt)}` : ""}
                    </span>
                  </span>
                  {state === "Working" ? (
                    <button
                      type="button"
                      className="btn-secondary relative overflow-hidden pl-5"
                      onClick={async () => {
                        if (!window.confirm("Turn off this link? The customer won't be able to open the proof with it any more.")) return;
                        await turnOffLink(job.id, proof.id, l.id);
                        router.refresh();
                      }}
                    >
                      <span
                        aria-hidden
                        className="absolute inset-y-0 left-0 w-1.5 bg-[repeating-linear-gradient(135deg,var(--color-accent)_0_4px,var(--color-ink)_4px_8px)]"
                      />
                      Turn off
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </Section>
  );
}

/** Size as written on a drawing: "1200 × 600 mm" (unit once, at the end). */
function formatSize(widthMm: number, heightMm: number, units: Units) {
  if (units === "mm") return `${Math.round(widthMm)} × ${Math.round(heightMm)} mm`;
  return `${formatLength(widthMm, units)} × ${formatLength(heightMm, units)}`;
}

function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Australia/Brisbane",
  }).format(new Date(iso));
}
