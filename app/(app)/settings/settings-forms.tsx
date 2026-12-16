"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton, TextArea, type FormState } from "@/components/form";
import { RequiredLegend } from "@/components/help";
import { ROLES, ROLE_HELP, ROLE_LABELS } from "@/lib/shops/roles";
import type { Tables } from "@/lib/supabase/database.types";
import { inviteMember, saveCategoryWaste, saveShopSettings } from "./actions";

export function ShopSettingsForm({ shop }: { shop: Tables<"shops"> }) {
  const [state, action] = useActionState<FormState, FormData>(saveShopSettings, {});
  return (
    <form action={action} className="card flex flex-col gap-4" noValidate>
      <RequiredLegend />
      <FormMessage state={state} />
      <Field name="name" label="Shop name" required state={state} defaultValue={shop.name} help="Your business name as customers know it. Prints on proofs and quotes." />
      <Field name="address" label="Address" state={state} defaultValue={shop.address} help="Prints on proofs and quotes." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field name="currency" label="Currency" required state={state} defaultValue={shop.currency} hint="AUD, NZD, GBP…" help="Money on quotes shows in this currency. Most Australian shops use AUD." />
        <Field name="tax_name" label="Tax name" required state={state} defaultValue={shop.tax_name} help="What the tax is called on quotes. In Australia it's GST." />
        <Field name="tax_rate" label="Tax rate %" required inputMode="decimal" state={state} defaultValue={shop.tax_rate} help="Added on top of quote totals. GST is 10%." />
        <Field name="units" label="Units" state={state} help="Millimetres or inches for sizes on screen. Changing it later keeps saved sizes correct.">
          <select id="f-units" name="units" defaultValue={state.values?.units ?? shop.units} className="field">
            <option value="mm">Millimetres</option>
            <option value="in">Inches</option>
          </select>
        </Field>
        <Field
          name="approval_expiry_days"
          label="Proof links expire after (days)"
          type="number"
          min={1}
          max={365}
          required
          state={state}
          defaultValue={shop.approval_expiry_days}
          helpEssential
          help="After this, the customer's proof link stops working and you send a new one. 14 is typical."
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
          help="One reminder email if the customer hasn't answered an emailed proof. 0 = no reminder."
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
          helpEssential
          help="Also called kerf: what the blade eats on each cut. Used to fit cuts into aluminium lengths. Usually 3."
        />
        <Field
          name="labour_rate"
          label="Labour rate per hour (ex tax)"
          inputMode="decimal"
          state={state}
          defaultValue={(shop.labour_rate_minor / 100).toFixed(2)}
          hint="What you charge customers per hour, e.g. 85.00"
          helpEssential
          help="Your hourly charge-out rate, ex GST, with your margin already in it. Quotes multiply it by labour hours."
        />
        <Field
          name="markup_pct"
          label="Markup on materials %"
          inputMode="decimal"
          state={state}
          defaultValue={shop.markup_pct}
          hint="Added to material cost on quotes, e.g. 40"
          helpEssential
          help="Your profit on materials only, not labour. 40% turns a $100 material cost into $140."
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
          helpEssential
          help="Share of the quote total (incl. GST) asked for on the quote PDF and tracked on the job. 0 = no deposit."
        />
      </div>
      <TextArea
        name="proof_disclaimer"
        label="Proof disclaimer"
        state={state}
        defaultValue={shop.proof_disclaimer}
        help="Small print on every proof, e.g. “Colours on screen are approximate. Check spelling.”"
      />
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
      <RequiredLegend />
      <FormMessage state={state} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
        <Field
          name="email"
          label="Email"
          type="email"
          required
          state={state}
          help="They join your shop by signing in with this exact email. SignOff doesn't email them, so tell them yourself."
        />
        <Field name="role" label="Role" state={state} help={<RoleHelp />} helpEssential>
          <select id="f-role" name="role" defaultValue={state.values?.role ?? "office"} className="field w-full min-w-0">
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

/** What each role can see and do, matching `can` in lib/shops/roles.ts. */
export function RoleHelp() {
  return (
    <span className="flex flex-col gap-1">
      <span>
        <b>Owner:</b> everything, including Settings and the team.
      </span>
      <span>
        <b>Office:</b> jobs, customers, quotes, proofs, materials and orders. No Settings.
      </span>
      <span>
        <b>Designer:</b> sees all jobs and makes proofs. No quotes, and can&apos;t change customers or materials.
      </span>
      <span>
        <b>Installer:</b> only jobs assigned to them, with the job sheet. No prices, materials or proof editing.
      </span>
    </span>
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
            helpEssential
            help="Extra added for offcuts, weeding and mistakes. 10–15% is common for vinyl, less for sheets."
          />
        ))}
      </div>
      <div>
        <SubmitButton>Save waste %</SubmitButton>
      </div>
    </form>
  );
}
