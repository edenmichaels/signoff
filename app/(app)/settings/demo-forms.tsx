"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { FormMessage, SubmitButton, type FormState } from "@/components/form";
import { makeDemoShop, removeDemoShop, restartDemoShop } from "./demo-actions";

export function MakeDemoForm() {
  const [state, action] = useActionState<FormState>(makeDemoShop, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormMessage state={state} />
      <div>
        <SubmitButton pending="Making the demo shop… (takes about 20 seconds)">Make a demo shop</SubmitButton>
      </div>
    </form>
  );
}

function ConfirmSubmit({ message, children, pending, className }: { message: string; children: string; pending: string; className: string }) {
  const status = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={status.pending}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {status.pending ? pending : children}
    </button>
  );
}

/** Shown only inside a demo shop. */
export function DemoShopForms() {
  const [restartState, restart] = useActionState<FormState>(restartDemoShop, {});
  const [deleteState, remove] = useActionState<FormState>(removeDemoShop, {});
  return (
    <div className="flex flex-col gap-3">
      <FormMessage state={restartState.message ? restartState : deleteState} />
      <div className="flex flex-wrap gap-3">
        <form action={restart}>
          <ConfirmSubmit
            className="btn-primary"
            pending="Starting again… (about 20 seconds)"
            message="Start the demo again? Everything changed in the demo shop is thrown away and the made-up jobs come back fresh. Your real shop isn't touched."
          >
            Start the demo again
          </ConfirmSubmit>
        </form>
        <form action={remove}>
          <ConfirmSubmit
            className="btn-secondary"
            pending="Deleting…"
            message="Delete the demo shop and everything in it? This can't be undone. Your real shop isn't touched."
          >
            Delete this demo shop
          </ConfirmSubmit>
        </form>
      </div>
    </div>
  );
}
