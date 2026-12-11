import { SkeletonBlock, SkeletonPage, SkeletonTitle } from "@/components/skeleton";
import { JOB_STATUSES } from "@/lib/jobs/status";

/** Matches the board: title + New job, the intro line, search, then one column per stage with 3 cards. */
export default function Loading() {
  return (
    <SkeletonPage className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SkeletonTitle className="w-28" />
        <SkeletonBlock className="h-11 w-28" />
      </div>
      <SkeletonBlock className="h-10 w-full max-w-2xl" />
      <SkeletonBlock className="h-11 w-full max-w-md" />
      <div aria-hidden="true" className="flex gap-3 overflow-hidden pb-4">
        {JOB_STATUSES.map((status) => (
          <div key={status} className="flex w-72 shrink-0 flex-col gap-2 rounded-xl border border-line bg-stone-100 p-2 dark:bg-stone-950">
            <div className="flex items-center justify-between gap-2 px-1 py-1">
              <SkeletonBlock className="h-5 w-24" />
              <SkeletonBlock className="h-5 w-6 rounded-full" />
            </div>
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-3">
                <SkeletonBlock className="h-4 w-24" />
                <SkeletonBlock className="h-5 w-full" />
                <SkeletonBlock className="h-4 w-32" />
                <SkeletonBlock className="h-11 w-full" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
