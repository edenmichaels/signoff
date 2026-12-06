"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton, TextArea, type FormState } from "@/components/form";
import type { Tables } from "@/lib/supabase/database.types";

export function CustomerForm({
  action,
  customer,
  submitLabel,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  customer?: Tables<"customers">;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  return (
    <form action={formAction} className="card flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <Field name="name" label="Customer or business name" required state={state} defaultValue={customer?.name} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="contact_name" label="Contact person" state={state} defaultValue={customer?.contact_name} />
        <Field name="phone" label="Phone" type="tel" state={state} defaultValue={customer?.phone} />
        <Field name="email" label="Email" type="email" state={state} defaultValue={customer?.email} />
        <Field name="billing_address" label="Billing address" state={state} defaultValue={customer?.billing_address} />
      </div>
      <TextArea name="notes" label="Notes" state={state} defaultValue={customer?.notes} />
      <div>
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
