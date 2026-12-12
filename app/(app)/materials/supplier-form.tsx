"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton, TextArea, type FormState } from "@/components/form";
import { RequiredLegend } from "@/components/help";
import type { Tables } from "@/lib/supabase/database.types";

export function SupplierForm({
  action,
  supplier,
  submitLabel,
  prefill,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  supplier?: Tables<"suppliers">;
  submitLabel: string;
  /** Starting values, e.g. from the map finder. */
  prefill?: Record<string, string>;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  return (
    <form action={formAction} className="card flex flex-col gap-4" noValidate>
      <RequiredLegend />
      <FormMessage state={state} />
      {prefill?.osm_id ? <input type="hidden" name="osm_id" value={prefill.osm_id} /> : null}
      {prefill?.favourite ? <input type="hidden" name="favourite" value="on" /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name" label="Supplier name" required state={state} defaultValue={supplier?.name ?? prefill?.name} />
        <Field name="branch" label="Branch" state={state} defaultValue={supplier?.branch} hint="e.g. Brisbane" help="Which store you deal with, if they have several." />
        <Field name="phone" label="Phone" type="tel" required state={state} defaultValue={supplier?.phone ?? prefill?.phone} hint="For phoning orders through" />
        <Field name="email" label="Orders email" type="email" required state={state} defaultValue={supplier?.email ?? prefill?.email} hint="Where orders get emailed. Usually on their invoice or website." />
        <Field name="website" label="Website" state={state} defaultValue={supplier?.website ?? prefill?.website} />
        <Field name="address" label="Address" state={state} defaultValue={supplier?.address ?? prefill?.address} />
      </div>
      <TextArea name="notes" label="Notes (account number, rep, delivery days)" state={state} defaultValue={supplier?.notes} />
      <div>
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
