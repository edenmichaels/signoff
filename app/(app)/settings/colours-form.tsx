"use client";

import { useActionState, useState, type CSSProperties } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form";
import { HelpTip } from "@/components/help";
import { BRAND_DEFAULTS, brandTokens, brandWarnings, normaliseHex } from "@/lib/brand/colours";
import { saveShopColours } from "./actions";

function ColourField({
  name,
  label,
  value,
  fallback,
  onChange,
  error,
}: {
  name: string;
  label: string;
  value: string;
  fallback: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  const id = `f-${name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`Pick the ${label.toLowerCase()}`}
          value={normaliseHex(value) ?? fallback}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 w-14 shrink-0 cursor-pointer rounded-[10px] border border-field bg-surface p-1"
        />
        <input
          id={id}
          name={name}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`${fallback.toUpperCase()} (SignOff's own)`}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          autoComplete="off"
          spellCheck={false}
          className="field w-full min-w-0 font-mono uppercase placeholder:normal-case"
        />
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Settings → Company colours: main and highlight colour, a live preview, and plain warnings. */
export function ColoursForm({ brand, highlight, shopName }: { brand: string | null; highlight: string | null; shopName: string }) {
  const [state, action] = useActionState<FormState, FormData>(saveShopColours, {});
  const [main, setMain] = useState(brand ?? "");
  const [hl, setHl] = useState(highlight ?? "");
  const tokens = brandTokens(normaliseHex(main), normaliseHex(hl)).light;
  const warnings = brandWarnings(normaliseHex(main), normaliseHex(hl));

  return (
    <form action={action} className="card flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ColourField name="brand_color" label="Main colour" value={main} fallback={BRAND_DEFAULTS.main} onChange={setMain} error={state.errors?.brand_color} />
        <ColourField
          name="highlight_color"
          label="Highlight colour"
          value={hl}
          fallback={BRAND_DEFAULTS.highlight}
          onChange={setHl}
          error={state.errors?.highlight_color}
        />
      </div>
      <p className="flex items-center gap-1.5 text-sm text-muted">
        Main: buttons, links and the coloured bars on proofs and quotes. Highlight: the current tab and small badges.
        <HelpTip essential label="company colours">
          Type your colour code from your logo or sign files (like #C2410C), or pick one. If a colour would make text hard to read, SignOff uses a darker or lighter shade of it. Leave both blank for SignOff&apos;s orange and yellow.
        </HelpTip>
      </p>

      <div aria-label="Preview" role="group" className="theme-light overflow-hidden rounded-xl border border-line bg-paper text-ink" style={tokens as CSSProperties}>
        <div className="flex items-center gap-3 bg-bar px-3 py-2 text-on-bar">
          <span className="font-heading text-lg font-extrabold">
            Sign<span className="ml-0.5 rounded-md bg-accent px-1 text-on-accent ring-1 ring-white/30 ring-inset">Off</span>
          </span>
          <span className="rounded-md bg-white/10 px-2 py-1 text-sm font-semibold shadow-[inset_0_-3px_0_var(--color-highlight)]">Jobs</span>
          <span className="ml-auto inline-flex size-7 items-center justify-center rounded-full bg-highlight text-xs font-bold text-on-highlight">
            {shopName.slice(0, 2).toUpperCase()}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 p-3">
          <span className="btn-primary pointer-events-none">New job</span>
          <span className="link">Open the quote</span>
          <span className="rounded-md bg-accent-tint px-2 py-1 text-sm font-semibold text-accent-dark">Next step</span>
          <span className="rounded-full bg-highlight px-2.5 py-0.5 text-sm font-bold text-on-highlight">3 new</span>
        </div>
      </div>

      {warnings.length > 0 ? (
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <SubmitButton>Save colours</SubmitButton>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setMain("");
            setHl("");
          }}
        >
          Use SignOff&apos;s orange
        </button>
      </div>
    </form>
  );
}
