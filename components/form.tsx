"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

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
  children?: ReactNode;
  ref?: React.Ref<HTMLInputElement>;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name" | "defaultValue">) {
  const error = state?.errors?.[name];
  const value = state?.values?.[name] ?? defaultValue ?? "";
  const id = `${idPrefix}-${name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
        {required ? <span className="text-accent"> *</span> : null}
      </label>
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
}: {
  name: string;
  label: string;
  state?: FormState;
  defaultValue?: string | null;
}) {
  const id = `f-${name}`;
  const error = state?.errors?.[name];
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <textarea
        id={id}
        name={name}
        rows={3}
        defaultValue={state?.values?.[name] ?? defaultValue ?? ""}
        aria-invalid={Boolean(error)}
        className="field py-2"
      />
      {error ? (
        <p role="alert" className="text-sm font-semibold text-danger">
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
