import type { ReactNode } from "react";
import { Check, CircleX } from "lucide-react";
import type { JobStatus } from "@/lib/jobs/status";
import { jobProgress, progressSummary } from "@/lib/jobs/steps";

/** Where the job is up to: 7 steps from Enquiry to Invoiced (one line plus a thin bar on phones), or "Cancelled". */
export function JobSteps({ status, help }: { status: JobStatus; help?: ReactNode }) {
  const progress = jobProgress(status);
  if (progress.cancelled) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <p className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 font-semibold text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
          <CircleX size={20} aria-hidden />
          Cancelled
        </p>
        {help}
      </div>
    );
  }
  return (
    <section aria-label="Job progress" className="flex flex-col gap-2">
      <div className="flex flex-col gap-1.5 md:hidden">
        <p className="flex items-center gap-1.5 font-semibold">
          {progressSummary(status)}
          {help}
        </p>
        <div className="h-1.5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700" aria-hidden>
          <div className="h-full rounded-full bg-accent" style={{ width: `${(progress.current / progress.total) * 100}%` }} />
        </div>
      </div>
      <div className="hidden items-start gap-1.5 md:flex">
        <ol className="flex flex-1">
          {progress.steps.map((s, i) => (
            <li
              key={s.status}
              aria-current={s.state === "current" ? "step" : undefined}
              className="relative flex flex-1 flex-col items-center gap-1 text-center text-sm"
            >
              {i < progress.steps.length - 1 ? (
                <span className={`absolute top-4 left-1/2 h-0.5 w-full ${s.state === "done" ? "bg-ink" : "bg-line"}`} aria-hidden />
              ) : null}
              <span
                className={`relative flex size-8 items-center justify-center rounded-full border-2 font-semibold tabular-nums ${
                  s.state === "done"
                    ? "border-ink bg-ink text-paper"
                    : s.state === "current"
                      ? "border-accent bg-accent text-on-accent"
                      : "border-line bg-surface text-muted"
                }`}
                aria-hidden
              >
                {s.state === "done" ? <Check size={18} strokeWidth={3} /> : i + 1}
              </span>
              <span className={s.state === "current" ? "font-bold text-accent" : s.state === "done" ? "font-semibold" : "text-muted"}>
                {s.label}
                {s.state === "done" ? <span className="sr-only"> (done)</span> : null}
                {s.state === "current" ? <span className="sr-only"> (where the job is now)</span> : null}
              </span>
            </li>
          ))}
        </ol>
        {help}
      </div>
    </section>
  );
}
