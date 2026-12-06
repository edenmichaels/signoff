"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton, type FormState } from "@/components/form";
import { createShop } from "./actions";

export function CreateShopForm() {
  const [state, action] = useActionState<FormState, FormData>(createShop, {});
  return (
    <form action={action} className="card flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <Field name="name" label="Shop name" required state={state} autoComplete="organization" />
      <div className="grid grid-cols-2 gap-4">
        <Field name="currency" label="Currency" defaultValue="AUD" required state={state} hint="3-letter code" />
        <Field name="units" label="Units" state={state}>
          <select id="f-units" name="units" defaultValue={state.values?.units ?? "mm"} className="field">
            <option value="mm">Millimetres</option>
            <option value="in">Inches</option>
          </select>
        </Field>
        <Field name="tax_name" label="Tax name" defaultValue="GST" required state={state} />
        <Field name="tax_rate" label="Tax rate %" defaultValue="10" inputMode="decimal" required state={state} />
      </div>
      <SubmitButton pending="Creating…">Create shop</SubmitButton>
    </form>
  );
}
