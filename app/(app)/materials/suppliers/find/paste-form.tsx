"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/form";
import { pasteFromGoogle, type PasteState } from "../../actions";

export function PasteForm() {
  const [state, action] = useActionState<PasteState, FormData>(pasteFromGoogle, {});
  return (
    <form action={action} className="card flex flex-col gap-3" aria-label="Paste from Google Maps">
      <h2 className="font-heading text-xl font-bold">Paste from Google Maps</h2>
      <p className="text-sm text-muted">
        On Google Maps, open the business and either click <strong>Share</strong> &gt; <strong>Copy link</strong>, or select the name,
        address, phone and website in the side panel and copy them (Ctrl+C). Paste here (Ctrl+V). The app fills in what it finds.
      </p>
      <label htmlFor="pasted" className="font-semibold">
        Link or details
      </label>
      <textarea id="pasted" name="pasted" rows={5} defaultValue={state.text ?? ""} className="field py-2" placeholder="https://maps.app.goo.gl/…" />
      {state.message ? (
        <p role="alert" className="font-semibold text-danger">
          {state.message}
        </p>
      ) : null}
      <div>
        <SubmitButton pending="Reading…">Fill in a new supplier</SubmitButton>
      </div>
    </form>
  );
}
