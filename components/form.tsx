"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { HelpTip } from "@/components/help";

/** Field label, with a * when required (the input itself carries `required` for screen readers) and an optional "?" tip. */
function FieldLabel({
  id,
  label,
  required,
  help,
  helpEssential,
}: {
  id: string;
  label: string;
  required?: boolean;
  help?: ReactNode;
  helpEssential?: boolean;
}) {
  const text = (
    <label htmlFor={id} className="font-semibold">
      {label}
      {required ? (
        <span aria-hidden="true" className="text-accent">
          {" "}
          *
        </span>
      ) : null}
    </label>
  );
  if (!help) return text;
  return (
    <div className="flex items-center gap-1.5">
      {text}
      <HelpTip label={label} essential={helpEssential}>
        {help}
      </HelpTip>
    </div>
  );
}

export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
};

export function Field({
  name,
  label,
  state,
  defaultValue,
  type = "text",
  required,
  hint,
  help,
  helpEssential,
  children,
  idPrefix = "f",
  ...rest
}: {
  name: string;
  label: string;
  /** Use when the same form appears more than once on a page, so ids stay unique. */
  idPrefix?: string;
  state?: FormState;
  defaultValue?: string | number | null;
  type?: string;
  required?: boolean;
  hint?: string;
  /** Short explanation shown by a "?" button after the label. */
  help?: ReactNode;
  /** Show the "?" even when the Help page's "Show all tips" is off. For settings that change prices. */
  helpEssential?: boolean;
  children?: ReactNode;
  ref?: React.Ref<HTMLInputElement>;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name" | "defaultValue">) {
  const error = state?.errors?.[name];
  const value = state?.values?.[name] ?? defaultValue ?? "";
  const id = `${idPrefix}-${name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel id={id} label={label} required={required} help={help} helpEssential={helpEssential} />
      {children ?? (
        <input
          id={id}
          name={name}
          type={type}
          defaultValue={String(value)}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className="field"
          {...rest}
        />
      )}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TextArea({
  name,
  label,
  state,
  defaultValue,
  required,
  hint,
  help,
  idPrefix = "f",
}: {
  name: string;
  label: string;
  state?: FormState;
  defaultValue?: string | null;
  required?: boolean;
  hint?: string;
  /** Short explanation shown by a "?" button after the label. */
  help?: ReactNode;
  /** Use when the same form appears more than once on a page, so ids stay unique. */
  idPrefix?: string;
}) {
  const id = `${idPrefix}-${name}`;
  const error = state?.errors?.[name];
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel id={id} label={label} required={required} help={help} />
      <textarea
        id={id}
        name={name}
        rows={3}
        defaultValue={state?.values?.[name] ?? defaultValue ?? ""}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className="field py-2"
      />
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function SubmitButton({ children, pending }: { children: ReactNode; pending?: string }) {
  const status = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={status.pending}>
      {status.pending ? (pending ?? "Saving…") : children}
    </button>
  );
}

export function FormMessage({ state }: { state?: FormState }) {
  if (!state?.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`rounded-lg border px-3 py-2 font-semibold ${
        state.ok ? "border-green-700 text-green-800" : "border-danger text-danger"
      }`}
    >
      {state.message}
    </p>
  );
}
