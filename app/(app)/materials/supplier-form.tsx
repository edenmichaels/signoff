"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton, TextArea, type FormState } from "@/components/form";
import type { Tables } from "@/lib/supabase/database.types";

export function SupplierForm({
  action,
  supplier,
  submitLabel,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  supplier?: Tables<"suppliers">;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  return (
    <form action={formAction} className="card flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name" label="Supplier name" required state={state} defaultValue={supplier?.name} />
        <Field name="branch" label="Branch" state={state} defaultValue={supplier?.branch} hint="e.g. Brisbane" />
        <Field name="phone" label="Phone" type="tel" required state={state} defaultValue={supplier?.phone} />
        <Field name="email" label="Orders email" type="email" required state={state} defaultValue={supplier?.email} hint="Where orders get emailed" />
        <Field name="website" label="Website" state={state} defaultValue={supplier?.website} />
        <Field name="address" label="Address" state={state} defaultValue={supplier?.address} />
      </div>
      <TextArea name="notes" label="Notes" state={state} defaultValue={supplier?.notes} />
      <div>
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
