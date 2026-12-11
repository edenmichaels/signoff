import Link from "next/link";
import type { NextStep } from "@/lib/jobs/next-step";

/**
 * What to do next on this job. Always shown (not dismissible) because it changes with the job.
 * On phones it stays fixed near the bottom of the screen, under the thumb, leaving room for a bottom tab bar.
 */
export function NextStepBar({ step }: { step: NextStep }) {
  return (
    <section
      aria-label="Next step"
      className="fixed inset-x-3 bottom-[calc(4.5rem_+_env(safe-area-inset-bottom))] z-20 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-l-4 border-amber-300 border-l-accent bg-amber-50 dark:border-amber-800 dark:bg-amber-950 px-3 py-2 shadow-lg md:static md:shadow-none"
    >
      <div className="flex-1">
        <p>
          <span className="font-semibold">Next step:</span> {step.text}
        </p>
        {step.note ? <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">{step.note}</p> : null}
      </div>
      {step.link ? (
        <Link href={step.link.href} className="inline-flex min-h-11 items-center font-semibold text-accent underline">
          {step.link.label}
        </Link>
      ) : null}
    </section>
  );
}
