"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Camera, Trash2, X } from "lucide-react";
import {
  PHOTO_BUCKET,
  PHOTO_INPUT_ID,
  PHOTO_JPEG_QUALITY,
  PHOTO_STAGES,
  PHOTO_STAGE_LABELS,
  jobFilePath,
  shrinkSize,
  type PhotoStage,
} from "@/lib/jobs/photos";
import { createClient } from "@/lib/supabase/client";
import { deletePhoto, savePhoto } from "./photo-actions";

export type PhotoView = { id: string; url: string; stage: string; note: string | null; when: string };

/** Draws the photo onto a canvas no bigger than 2000px on the long side and saves it as a JPEG. */
async function shrinkPhoto(file: File): Promise<Blob> {
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const { width, height } = shrinkSize(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.drawImage(img, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no jpeg"))), "image/jpeg", PHOTO_JPEG_QUALITY),
    );
  } finally {
    URL.revokeObjectURL(src);
  }
}

/** The big "Take photo" button, the stage picker and an optional note. Opens the phone's back camera directly. */
export function PhotoCamera({ jobId, shopId, firstPhoto }: { jobId: string; shopId: string; firstPhoto: boolean }) {
  const router = useRouter();
  const [stage, setStage] = useState<PhotoStage>(firstPhoto ? "before" : "after");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  async function onFile(file: File) {
    setMessage(null);
    setBusy(true);
    // Taken from the installer's bottom bar: bring the photos into view so they see it saving.
    box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    try {
      let jpeg: Blob;
      try {
        jpeg = await shrinkPhoto(file);
      } catch {
        throw new Error("That photo couldn't be read. Take it again, or pick a JPG or PNG.");
      }
      const path = jobFilePath(shopId, jobId, `${crypto.randomUUID()}.jpg`);
      const { error } = await createClient().storage.from(PHOTO_BUCKET).upload(path, jpeg, { contentType: "image/jpeg", upsert: false });
      if (error) throw new Error("The photo didn't upload. Check your phone has signal and try again.");
      const r = await savePhoto({ jobId, stage, note, path });
      setMessage({ ok: r.ok, text: r.message });
      if (r.ok) {
        setNote("");
        router.refresh();
      }
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "The photo didn't save. Try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={box} className="card flex flex-col gap-3">
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 font-semibold">What is this photo?</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PHOTO_STAGES.map((s) => (
            <label
              key={s}
              className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 font-semibold has-checked:border-2 has-checked:border-ink has-checked:bg-stone-100 dark:has-checked:bg-stone-700 has-focus-visible:outline-3 has-focus-visible:outline-accent"
            >
              <input type="radio" name="photo-stage" value={s} checked={stage === s} onChange={() => setStage(s)} className="size-4 accent-ink" />
              {PHOTO_STAGE_LABELS[s]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1">
        <span className="font-semibold">
          Note <span className="font-normal text-muted">(optional)</span>
        </span>
        <input type="text" className="field" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Crack in the wall left of the door" />
      </label>
      <label
        htmlFor={PHOTO_INPUT_ID}
        aria-disabled={busy}
        className={`btn-primary min-h-14 w-full cursor-pointer gap-2 text-lg ${busy ? "pointer-events-none opacity-60" : ""}`}
      >
        <Camera size={20} aria-hidden="true" />
        {busy ? "Saving photo…" : "Take photo"}
      </label>
      <input
        id={PHOTO_INPUT_ID}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        disabled={busy}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void onFile(f);
          e.target.value = "";
        }}
      />
      {message ? (
        <p role="status" className={message.ok ? "font-semibold text-green-800" : "font-semibold text-danger"}>
          {message.text}
        </p>
      ) : null}
    </div>
  );
}

/** Thumbnails of the job's photos. Tapping one opens it large; owner and office can delete it from there. */
export function PhotoGrid({ jobId, photos, canDelete }: { jobId: string; photos: PhotoView[]; canDelete: boolean }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const open = photos.find((p) => p.id === openId) ?? null;

  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {photos.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className="flex w-full flex-col overflow-hidden rounded-lg border border-line bg-surface text-left hover:border-accent focus-visible:outline-3 focus-visible:outline-accent"
              onClick={() => {
                setError(null);
                setOpenId(p.id);
                dialog.current?.showModal();
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`${p.stage} photo, ${p.when}`} loading="lazy" className="aspect-square w-full object-cover" />
              <span className="px-2 py-1 text-sm">
                <span className="font-semibold">{p.stage}</span> <span className="text-muted">{p.when}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialog}
        aria-label={open ? `${open.stage} photo` : "Photo"}
        onClose={() => setOpenId(null)}
        className="m-auto max-h-[95dvh] w-[min(64rem,95vw)] rounded-xl border border-line bg-surface p-3 text-ink backdrop:bg-black/70"
      >
        {open ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <p>
                <span className="font-heading text-lg font-bold">{open.stage}</span> <span className="text-muted">{open.when}</span>
                {open.note ? <span className="block">{open.note}</span> : null}
              </p>
              <button type="button" className="btn-secondary gap-2" onClick={() => dialog.current?.close()}>
                <X size={18} aria-hidden="true" />
                Close
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={open.url} alt={`${open.stage} photo, ${open.when}`} className="max-h-[75dvh] w-full object-contain" />
            {canDelete ? (
              <button
                type="button"
                className="btn-secondary gap-2 self-start text-danger"
                disabled={pending}
                onClick={() => {
                  if (!window.confirm("Delete this photo? This can't be undone.")) return;
                  start(async () => {
                    const r = await deletePhoto(jobId, open.id);
                    if (!r.ok) return setError(r.message);
                    dialog.current?.close();
                    router.refresh();
                  });
                }}
              >
                <Trash2 size={18} aria-hidden="true" />
                {pending ? "Deleting…" : "Delete photo"}
              </button>
            ) : null}
            {error ? (
              <p role="alert" className="font-semibold text-danger">
                {error}
              </p>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
