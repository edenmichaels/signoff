"use client";

import { useActionState, useState } from "react";
import { Car, Check, Signpost } from "lucide-react";
import { RequiredLegend } from "@/components/help";
import { Field, FormMessage, SubmitButton, TextArea, type FormState } from "@/components/form";
import { JOB_TYPE_LABELS, JOB_TYPES, WRAP_COVERAGE_LABELS, WRAP_COVERAGES, type JobType } from "@/lib/jobs/job-type";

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
  initial?: Partial<
    Record<
      "title" | "customer_id" | "site_id" | "due_date" | "assigned_to" | "notes" | "job_type" | "vehicle_make_model" | "vehicle_colour" | "vehicle_rego" | "wrap_coverage",
      string | null
    >
  > & {
    is_outdoor?: boolean;
    is_curved?: boolean;
  };
  submitLabel: string;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  const [customerId, setCustomerId] = useState(state.values?.customer_id ?? initial?.customer_id ?? "");
  const customerSites = sites.filter((s) => s.customerId === customerId);
  const [jobType, setJobType] = useState<JobType>(
    (state.values?.job_type ?? initial?.job_type) === "vehicle" ? "vehicle" : "sign",
  );
  const isVehicle = jobType === "vehicle";

  return (
    <form action={formAction} className="card flex flex-col gap-4" noValidate>
      <RequiredLegend />
      <FormMessage state={state} />
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 font-semibold">What is the job?</legend>
        <div className="grid grid-cols-2 gap-2 sm:max-w-md">
          {JOB_TYPES.map((t) => {
            const picked = jobType === t;
            const Icon = t === "vehicle" ? Car : Signpost;
            return (
              <label
                key={t}
                className={`flex min-h-16 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 px-3 text-lg has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
                  picked ? "border-ink bg-stone-100 font-bold dark:bg-stone-700" : "border-line bg-surface font-semibold"
                }`}
              >
                <input type="radio" name="job_type" value={t} checked={picked} onChange={() => setJobType(t)} className="sr-only" />
                {picked ? <Check size={20} aria-hidden="true" /> : <Icon size={20} aria-hidden="true" />}
                {JOB_TYPE_LABELS[t]}
              </label>
            );
          })}
        </div>
        <p className="text-sm text-muted">Sets which proof the job gets: a sign proof or a vehicle wrap proof.</p>
      </fieldset>
      {isVehicle ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="vehicle_make_model" label="Make, model and year" state={state} defaultValue={initial?.vehicle_make_model} hint="e.g. Toyota HiAce 2022" />
          <Field name="vehicle_colour" label="Vehicle colour" state={state} defaultValue={initial?.vehicle_colour} hint="The paint colour under the wrap" />
          <Field name="vehicle_rego" label="Rego" state={state} defaultValue={initial?.vehicle_rego} hint="Registration plate" />
          <Field name="wrap_coverage" label="Wrap coverage" state={state}>
            <select id="f-wrap_coverage" name="wrap_coverage" className="field" defaultValue={state.values?.wrap_coverage ?? initial?.wrap_coverage ?? ""}>
              <option value="">Not decided yet</option>
              {WRAP_COVERAGES.map((c) => (
                <option key={c} value={c}>
                  {WRAP_COVERAGE_LABELS[c]}
                </option>
              ))}
            </select>
          </Field>
        </div>
      ) : null}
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
          label={isVehicle ? "Where is the vehicle kept?" : "Where will the signs go?"}
          state={state}
          help="Outdoor jobs warn you if a material is indoor-only or needs a laminate."
        >
          <select id="f-is_outdoor" name="is_outdoor" className="field" defaultValue={state.values?.is_outdoor ?? (initial?.is_outdoor === false ? "indoor" : "outdoor")}>
            <option value="outdoor">Outdoors</option>
            <option value="indoor">Indoors</option>
          </select>
        </Field>
        {isVehicle ? (
          // Vehicles always need cast vinyl, so the calendered-vinyl warning stays on.
          <input type="hidden" name="is_curved" value="yes" />
        ) : (
          <Field
            name="is_curved"
            label="Curved surface?"
            state={state}
            help="Curves need cast vinyl. You'll be warned if a calendered vinyl is picked."
          >
            <select id="f-is_curved" name="is_curved" className="field" defaultValue={state.values?.is_curved ?? (initial?.is_curved ? "yes" : "no")}>
              <option value="no">No, flat</option>
              <option value="yes">Yes, curved</option>
            </select>
          </Field>
        )}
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
