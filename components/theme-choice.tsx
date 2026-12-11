"use client";

import { useSyncExternalStore } from "react";
import { THEME_CHANGED_EVENT, THEME_CHOICES, THEME_CHOICE_LABELS, THEME_STORAGE_KEY, parseThemeChoice, type ThemeChoice } from "@/lib/theme";

function readChoice(): ThemeChoice {
  try {
    return parseThemeChoice(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(THEME_CHANGED_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(THEME_CHANGED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** "Appearance: Light / Dark / Match my device". Saved on this device only; the inline script in app/layout.tsx applies it. */
export function ThemeChoicePicker() {
  const choice = useSyncExternalStore(subscribe, readChoice, () => "system" as ThemeChoice);

  function pick(next: ThemeChoice) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage blocked (private mode): the choice still applies until the page is reloaded.
      document.documentElement.classList.toggle("dark", next === "dark" || (next === "system" && matchMedia("(prefers-color-scheme: dark)").matches));
      return;
    }
    window.dispatchEvent(new Event(THEME_CHANGED_EVENT));
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-semibold">Appearance</legend>
      <div className="flex flex-wrap gap-2">
        {THEME_CHOICES.map((c) => (
          <label
            key={c}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-3 font-semibold has-checked:border-2 has-checked:border-ink has-focus-visible:outline-3 has-focus-visible:outline-accent"
          >
            <input type="radio" name="theme" value={c} checked={choice === c} onChange={() => pick(c)} className="size-4 accent-accent" />
            {THEME_CHOICE_LABELS[c]}
          </label>
        ))}
      </div>
      <p className="text-sm text-muted">Dark is easier on the eyes at night and on early installs. Saved on this device only. Customer proofs and PDFs always stay light.</p>
    </fieldset>
  );
}
