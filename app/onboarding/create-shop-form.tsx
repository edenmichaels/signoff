"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton, type FormState } from "@/components/form";
import { RequiredLegend } from "@/components/help";
import { createShop } from "./actions";

export function CreateShopForm() {
  const [state, action] = useActionState<FormState, FormData>(createShop, {});
  return (
    <form action={action} className="card flex flex-col gap-4" noValidate>
      <RequiredLegend />
      <FormMessage state={state} />
      <Field
        name="name"
        label="Shop name"
        required
        state={state}
        autoComplete="organization"
        help="Your business name as customers know it. Prints on proofs and quotes."
      />
      <div className="grid grid-cols-2 gap-4">
        <Field name="currency" label="Currency" defaultValue="AUD" required state={state} hint="3-letter code" help="Money on quotes shows in this currency. Most Australian shops use AUD." />
        <Field name="units" label="Units" state={state} help="How you measure signs. Millimetres is standard in Australia.">
          <select id="f-units" name="units" defaultValue={state.values?.units ?? "mm"} className="field">
            <option value="mm">Millimetres</option>
            <option value="in">Inches</option>
          </select>
        </Field>
        <Field name="tax_name" label="Tax name" defaultValue="GST" required state={state} help="What the tax is called on quotes. In Australia it's GST." />
        <Field name="tax_rate" label="Tax rate %" defaultValue="10" inputMode="decimal" required state={state} help="Added on top of quote totals. GST is 10%." />
      </div>
      <SubmitButton pending="Creating…">Create shop</SubmitButton>
    </form>
  );
}
