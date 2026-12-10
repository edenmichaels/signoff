"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { HelpTip } from "@/components/help";
import { createClient } from "@/lib/supabase/client";
import { saveLogo } from "./actions";

const MAX_LOGO_BYTES = 5 * 1024 * 1024;

export function LogoForm({ shopId, logoUrl }: { shopId: string; logoUrl: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function onFile(file: File) {
    setMessage(null);
    const ext = file.type === "image/png" ? "png" : file.type === "image/jpeg" ? "jpg" : null;
    if (!ext) return setMessage({ ok: false, text: "The logo needs to be a PNG or JPG." });
    if (file.size > MAX_LOGO_BYTES) return setMessage({ ok: false, text: "That logo is over 5 MB. Save a smaller copy." });
    setBusy(true);
    try {
      const path = `${shopId}/logo-${Date.now()}.${ext}`;
      const { error } = await createClient().storage.from("shop-assets").upload(path, file, { contentType: file.type });
      if (error) throw new Error("Upload failed. Try again.");
      const r = await saveLogo(path);
      setMessage({ ok: r.ok, text: r.message });
      router.refresh();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card flex flex-col gap-3">
      <div className="flex items-center gap-1.5">
        <p className="font-semibold">Logo (shows on proofs)</p>
        <HelpTip label="the logo">PNG or JPG, up to 5 MB. Prints at the top of every proof. Looks best on a white background.</HelpTip>
      </div>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="Your shop logo" className="max-h-24 w-auto self-start" />
      ) : (
        <p className="text-muted">No logo yet.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <label htmlFor="logo-file" className="btn-secondary cursor-pointer">
          {busy ? "Uploading…" : logoUrl ? "Change logo" : "Upload logo"}
        </label>
        <input
          id="logo-file"
          type="file"
          accept="image/png,image/jpeg"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onFile(f);
            e.target.value = "";
          }}
        />
        {logoUrl ? (
          <button
            type="button"
            className="btn-secondary"
            disabled={busy}
            onClick={async () => {
              const r = await saveLogo(null);
              setMessage({ ok: r.ok, text: r.message });
              router.refresh();
            }}
          >
            Remove logo
          </button>
        ) : null}
      </div>
      {message ? (
        <p role="status" className={message.ok ? "text-green-800" : "text-red-700"}>
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
