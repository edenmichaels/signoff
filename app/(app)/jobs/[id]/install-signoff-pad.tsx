"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type PointerEvent } from "react";
import { Eraser, PenLine } from "lucide-react";
import { PHOTO_BUCKET, jobFilePath } from "@/lib/jobs/photos";
import { createClient } from "@/lib/supabase/client";
import { deleteInstallSignoff, saveInstallSignoff } from "./photo-actions";

/** Name box, a finger-signature area and Save. The signature is saved as a PNG next to the job's photos. */
export function SignoffPad({ jobId, shopId, statement }: { jobId: string; shopId: string; statement: string }) {
  const router = useRouter();
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [name, setName] = useState("");
  const [hasInk, setHasInk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  /** Sizes the canvas to its box (sharp on high-res phones) and paints it white. Also clears it. */
  function reset() {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const ratio = window.devicePixelRatio || 1;
    c.width = Math.round(c.clientWidth * ratio);
    c.height = Math.round(c.clientHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.clientWidth, c.clientHeight);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#1c1917";
    last.current = null;
    setHasInk(false);
  }

  // Turning the phone changes the box size, which wipes a canvas, so start the signature again.
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let width = 0;
    const observer = new ResizeObserver(() => {
      if (c.clientWidth === width) return;
      width = c.clientWidth;
      reset();
    });
    observer.observe(c);
    return () => observer.disconnect();
  }, []);

  function point(e: PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function draw(to: { x: number; y: number }) {
    const ctx = canvas.current?.getContext("2d");
    const from = last.current;
    if (!ctx || !from) return;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x + (to.x === from.x && to.y === from.y ? 0.1 : 0), to.y);
    ctx.stroke();
    last.current = to;
  }

  async function save() {
    setMessage(null);
    if (!name.trim()) return setMessage({ ok: false, text: "Ask the customer to type their name." });
    if (!hasInk) return setMessage({ ok: false, text: "Ask the customer to sign in the white box." });
    const c = canvas.current;
    if (!c) return;
    setBusy(true);
    try {
      const png = await new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("no png"))), "image/png"));
      const path = jobFilePath(shopId, jobId, `signoff-${crypto.randomUUID()}.png`);
      const { error } = await createClient().storage.from(PHOTO_BUCKET).upload(path, png, { contentType: "image/png", upsert: false });
      if (error) throw new Error("The signature didn't upload. Check your phone has signal and try again.");
      const r = await saveInstallSignoff({ jobId, name, path });
      setMessage({ ok: r.ok, text: r.message });
      if (r.ok) router.refresh();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "The sign-off didn't save. Try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card flex flex-col gap-3">
      <p className="font-heading text-lg font-bold">{statement}</p>
      <label className="flex flex-col gap-1">
        <span className="font-semibold">Customer&rsquo;s full name</span>
        <input type="text" className="field" autoComplete="off" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="flex flex-col gap-1">
        <span id="signature-label" className="font-semibold">
          Sign here with your finger
        </span>
        <canvas
          ref={canvas}
          role="img"
          aria-labelledby="signature-label"
          className="h-48 w-full touch-none rounded-lg border-2 border-dashed border-line bg-white theme-light"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            last.current = point(e);
            draw(point(e));
            setHasInk(true);
          }}
          onPointerMove={(e) => {
            if (last.current) draw(point(e));
          }}
          onPointerUp={() => (last.current = null)}
          onPointerCancel={() => (last.current = null)}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-secondary min-h-14 gap-2" disabled={busy} onClick={reset}>
          <Eraser size={20} aria-hidden="true" />
          Clear
        </button>
        <button type="button" className="btn-primary min-h-14 gap-2" disabled={busy} onClick={() => void save()}>
          <PenLine size={20} aria-hidden="true" />
          {busy ? "Saving…" : "Save sign-off"}
        </button>
      </div>
      {message ? (
        <p role="status" className={message.ok ? "font-semibold text-green-800" : "font-semibold text-danger"}>
          {message.text}
        </p>
      ) : null}
    </div>
  );
}

/** Removes a sign-off done by mistake (owner and office), so the customer can sign again. */
export function RemoveSignoffButton({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        className="btn-secondary self-start"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("Remove this sign-off? The customer will need to sign again.")) return;
          start(async () => {
            const r = await deleteInstallSignoff(jobId);
            if (!r.ok) return setError(r.message);
            router.refresh();
          });
        }}
      >
        {pending ? "Removing…" : "Remove sign-off"}
      </button>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
