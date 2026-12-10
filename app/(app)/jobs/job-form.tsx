"use client";

import { useActionState, useState } from "react";
import { RequiredLegend } from "@/components/help";
import { Field, FormMessage, SubmitButton, TextArea, type FormState } from "@/components/form";

type Option = { id: string; label: string };
type SiteOption = Option & { customerId: string };

export function JobForm({
  action,
  customers,
  sites,
  people,
  initial,
  submitLabel,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  customers: Option[];
  sites: SiteOption[];
  people: Option[];
  initial?: Partial<Record<"title" | "customer_id" | "site_id" | "due_date" | "assigned_to" | "notes", string | null>> & {
    is_outdoor?: boolean;
    is_curved?: boolean;
  };
  submitLabel: string;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  const [customerId, setCustomerId] = useState(state.values?.customer_id ?? initial?.customer_id ?? "");
  const customerSites = sites.filter((s) => s.customerId === customerId);

  return (
    <form action={formAction} className="card flex flex-col gap-4" noValidate>
      <RequiredLegend />
      <FormMessage state={state} />
      <Field name="title" label="Job title" required state={state} defaultValue={initial?.title} hint="e.g. Shopfront fascia and window graphics" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          name="customer_id"
          label="Customer"
          required
          state={state}
          help="Who's paying. Not listed? Add them under Customers first."
        >
          <select
            id="f-customer_id"
            name="customer_id"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            className="field"
            aria-invalid={Boolean(state.errors?.customer_id)}
          >
            <option value="">Choose a customer…</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
        <Field
          name="site_id"
          label="Site"
          state={state}
          help="Where the signs go. Add sites on the customer's page. Leave “No site yet” if you don't know."
          hint={customerId && customerSites.length === 0 ? "No sites for this customer yet. Add one on the customer's page." : undefined}>
          <select
            id="f-site_id"
            name="site_id"
            key={customerId}
            defaultValue={state.values?.site_id ?? initial?.site_id ?? ""}
            className="field"
            disabled={!customerId}
          >
            <option value="">{customerId ? "No site yet" : "Choose a customer first"}</option>
            {customerSites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
        <Field
          name="due_date"
          label="Due date"
          type="date"
          state={state}
          defaultValue={initial?.due_date}
          help="When the customer needs it installed. Installers see their jobs soonest first."
        />
        <Field
          name="assigned_to"
          label="Assigned to"
          state={state}
          hint="Installer or person responsible. Installers only see jobs assigned to them."
        >
          <select
            id="f-assigned_to"
            name="assigned_to"
            defaultValue={state.values?.assigned_to ?? initial?.assigned_to ?? ""}
            className="field"
          >
            <option value="">Nobody yet</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          name="is_outdoor"
          label="Where will the signs go?"
          state={state}
          help="Outdoor jobs warn you if a material is indoor-only or needs a laminate."
        >
          <select id="f-is_outdoor" name="is_outdoor" className="field" defaultValue={state.values?.is_outdoor ?? (initial?.is_outdoor === false ? "indoor" : "outdoor")}>
            <option value="outdoor">Outdoors</option>
            <option value="indoor">Indoors</option>
          </select>
        </Field>
        <Field
          name="is_curved"
          label="Curved surface or vehicle?"
          state={state}
          help="Curves and vehicles need cast vinyl. You'll be warned if a calendered vinyl is picked."
        >
          <select id="f-is_curved" name="is_curved" className="field" defaultValue={state.values?.is_curved ?? (initial?.is_curved ? "yes" : "no")}>
            <option value="no">No, flat</option>
            <option value="yes">Yes, curves or a vehicle</option>
          </select>
        </Field>
      </div>
      <TextArea
        name="notes"
        label="Notes for the team"
        state={state}
        defaultValue={initial?.notes}
        help="Access, colours to match, council approval: anything the team needs. The customer doesn't see this."
      />
      <div>
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
