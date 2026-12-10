"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton, TextArea, type FormState } from "@/components/form";
import { RequiredLegend } from "@/components/help";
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
      <RequiredLegend />
      <FormMessage state={state} />
      <Field name="name" label="Customer or business name" required state={state} defaultValue={customer?.name} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="contact_name" label="Contact person" help="Who you deal with, usually the person who checks and approves proofs." state={state} defaultValue={customer?.contact_name} />
        <Field name="phone" label="Phone" type="tel" state={state} defaultValue={customer?.phone} />
        <Field name="email" label="Email" type="email" help="Proof links and reminders are emailed here." state={state} defaultValue={customer?.email} />
        <Field name="billing_address" label="Billing address" help="Where invoices go. The address where signs are installed is added under Sites." state={state} defaultValue={customer?.billing_address} />
      </div>
      <TextArea name="notes" label="Notes" hint="Only your team sees these." state={state} defaultValue={customer?.notes} />
      <div>
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
