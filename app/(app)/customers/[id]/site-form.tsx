"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton, type FormState } from "@/components/form";
import { RequiredLegend } from "@/components/help";

export function SiteForm({ action }: { action: (prev: FormState, form: FormData) => Promise<FormState> }) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  return (
    <form action={formAction} className="flex flex-col gap-3" noValidate key={state.ok ? state.message : "form"}>
      <RequiredLegend />
      <FormMessage state={state} />
      <Field name="address" label="Site address" required state={state} hint="Full street address, so installers can get directions." />
      <Field name="notes" label="Site notes" state={state} hint="Access, parking, height, power…" />
      <div>
        <SubmitButton>Add site</SubmitButton>
      </div>
    </form>
  );
}
