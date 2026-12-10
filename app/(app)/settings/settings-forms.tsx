"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton, TextArea, type FormState } from "@/components/form";
import { ROLES, ROLE_HELP, ROLE_LABELS } from "@/lib/shops/roles";
import type { Tables } from "@/lib/supabase/database.types";
import { inviteMember, saveCategoryWaste, saveShopSettings } from "./actions";

export function ShopSettingsForm({ shop }: { shop: Tables<"shops"> }) {
  const [state, action] = useActionState<FormState, FormData>(saveShopSettings, {});
  return (
    <form action={action} className="card flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <Field name="name" label="Shop name" required state={state} defaultValue={shop.name} />
      <Field name="address" label="Address" state={state} defaultValue={shop.address} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field name="currency" label="Currency" required state={state} defaultValue={shop.currency} hint="AUD, NZD, GBP…" />
        <Field name="tax_name" label="Tax name" required state={state} defaultValue={shop.tax_name} />
        <Field name="tax_rate" label="Tax rate %" required inputMode="decimal" state={state} defaultValue={shop.tax_rate} />
        <Field name="units" label="Units" state={state}>
          <select id="f-units" name="units" defaultValue={state.values?.units ?? shop.units} className="field">
            <option value="mm">Millimetres</option>
            <option value="in">Inches</option>
          </select>
        </Field>
        <Field
          name="approval_expiry_days"
          label="Approval links last (days)"
          type="number"
          min={1}
          max={365}
          state={state}
          defaultValue={shop.approval_expiry_days}
        />
        <Field
          name="approval_reminder_days"
          label="Remind the customer after (days)"
          type="number"
          min={0}
          max={60}
          state={state}
          defaultValue={shop.approval_reminder_days}
          hint="0 turns reminders off"
        />
        <Field
          name="kerf_mm"
          label="Saw blade width (mm)"
          type="number"
          step="0.1"
          min={0}
          max={20}
          state={state}
          defaultValue={shop.kerf_mm}
          hint="Lost on each cut when working out aluminium lengths"
        />
        <Field
          name="labour_rate"
          label="Labour rate per hour (ex tax)"
          inputMode="decimal"
          state={state}
          defaultValue={(shop.labour_rate_minor / 100).toFixed(2)}
          hint="What you charge customers per hour, e.g. 85.00"
        />
        <Field
          name="markup_pct"
          label="Markup on materials %"
          inputMode="decimal"
          state={state}
          defaultValue={shop.markup_pct}
          hint="Added to material cost on quotes, e.g. 40"
        />
        <Field
          name="deposit_percent"
          label="Deposit before work starts (%)"
          type="number"
          min={0}
          max={100}
          step="1"
          state={state}
          defaultValue={shop.deposit_percent}
          hint="0 = no deposit"
        />
      </div>
      <TextArea name="proof_disclaimer" label="Proof disclaimer" state={state} defaultValue={shop.proof_disclaimer} />
      <div>
        <SubmitButton>Save settings</SubmitButton>
      </div>
    </form>
  );
}

export function InviteForm() {
  const [state, action] = useActionState<FormState, FormData>(inviteMember, {});
  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <FormMessage state={state} />
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Field name="email" label="Email" type="email" required state={state} />
        <Field name="role" label="Role" state={state}>
          <select id="f-role" name="role" defaultValue={state.values?.role ?? "office"} className="field">
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}: {ROLE_HELP[r]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div>
        <SubmitButton>Invite</SubmitButton>
      </div>
    </form>
  );
}

export function CategoryWasteForm({ categories }: { categories: { id: string; name: string; wastePct: number }[] }) {
  const [state, action] = useActionState<FormState, FormData>(saveCategoryWaste, {});
  return (
    <form action={action} className="card flex flex-col gap-4" noValidate aria-label="Material waste">
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {categories.map((c) => (
          <Field
            key={c.id}
            idPrefix="waste"
            name={`waste_${c.id}`}
            label={`${c.name} waste %`}
            type="number"
            min={0}
            max={100}
            step="1"
            state={state}
            defaultValue={c.wastePct}
          />
        ))}
      </div>
      <div>
        <SubmitButton>Save waste %</SubmitButton>
      </div>
    </form>
  );
}
