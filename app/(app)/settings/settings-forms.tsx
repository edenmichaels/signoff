"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton, TextArea, type FormState } from "@/components/form";
import { ROLES, ROLE_HELP, ROLE_LABELS } from "@/lib/shops/roles";
import type { Tables } from "@/lib/supabase/database.types";
import { inviteMember, saveShopSettings } from "./actions";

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
      </div>
      <TextArea name="proof_disclaimer" label="Proof disclaimer" state={state} defaultValue={shop.proof_disclaimer} />
      <p className="text-sm text-muted">Default waste % per material arrives with materials (Phase 4).</p>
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
