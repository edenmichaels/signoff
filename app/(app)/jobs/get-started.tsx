"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { getHintStorage, hideHint, isHintHidden } from "@/lib/hint-storage";
import type { Checklist } from "@/lib/onboarding/checklist";

// Stored like a page intro bar, so the Help page's "Show page tips again" brings it back too.
const HINT_ID = "jobs-get-started";

function subscribeStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** The owner's setup checklist above the board. Hidden once every step is done or the × is pressed. */
export function GetStarted({ list }: { list: Checklist }) {
  const stored = useSyncExternalStore(
    subscribeStorage,
    () => isHintHidden(getHintStorage(), HINT_ID),
    () => false,
  );
  // Hides it for this visit even when storage can't save the choice.
  const [dismissed, setDismissed] = useState(false);
  if (list.allDone || stored || dismissed) return null;

  return (
    <section className="card flex flex-col gap-2" aria-labelledby="get-started">
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <h2 id="get-started" className="font-heading text-lg font-bold">
            Get started <span className="text-base font-normal text-muted">({list.doneCount} of {list.total} done)</span>
          </h2>
          <p className="text-sm text-muted">Each step ticks itself when you do it.</p>
        </div>
        <button
          type="button"
          aria-label="Hide the get started list"
          onClick={() => {
            hideHint(getHintStorage(), HINT_ID);
            setDismissed(true);
          }}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-xl leading-none text-muted hover:bg-stone-100 hover:text-ink dark:hover:bg-stone-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>
      <ol className="flex flex-col divide-y divide-stone-200 dark:divide-stone-700">
        {list.steps.map((s) => (
          <li key={s.id} className="flex items-center gap-2 py-2">
            <span
              aria-hidden="true"
              className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${s.done ? "border-green-700 bg-green-700 text-white" : "border-line text-transparent"}`}
            >
              ✓
            </span>
            {s.done ? (
              <span className="text-muted line-through">
                {s.label}
                <span className="sr-only"> (done)</span>
              </span>
            ) : (
              <Link href={s.href} className="font-semibold text-accent hover:underline">
                {s.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
