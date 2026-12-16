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

function useListHidden(): boolean {
  return useSyncExternalStore(
    subscribeStorage,
    () => isHintHidden(getHintStorage(), HINT_ID),
    () => false,
  );
}

/** One line on the Jobs board pointing to the list on the Dashboard. Gone once the list is done or hidden. */
export function GetStartedLink({ doneCount, total }: { doneCount: number; total: number }) {
  if (useListHidden() || doneCount >= total) return null;
  return (
    <Link href="/dashboard#get-started" className="link self-start font-semibold">
      Set up your shop: {doneCount} of {total} done
    </Link>
  );
}

/** The owner's setup checklist at the top of the Dashboard. Hidden once every step is done or the × is pressed. */
export function GetStarted({ list }: { list: Checklist }) {
  const stored = useListHidden();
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
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-xl leading-none text-muted hover:bg-sunken hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>
      <ol className="flex flex-col divide-y divide-line">
        {list.steps.map((s) => (
          <li key={s.id} className="flex items-center gap-2 py-2">
            <span
              aria-hidden="true"
              className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${s.done ? "border-stage-approved bg-stage-approved text-white" : "border-line text-transparent"}`}
            >
              ✓
            </span>
            {s.done ? (
              <span className="text-muted line-through">
                {s.label}
                <span className="sr-only"> (done)</span>
              </span>
            ) : (
              <Link href={s.href} className="link">
                {s.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
