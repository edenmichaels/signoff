import { SkeletonBlock, SkeletonCard, SkeletonPage, SkeletonTitle } from "@/components/skeleton";

/** Matches the job page: number + title + status, the next-step bar, customer/site tiles, then proofs and history. */
export default function Loading() {
  return (
    <SkeletonPage>
      <div className="flex flex-col gap-2">
        <SkeletonBlock className="h-5 w-32" />
        <SkeletonTitle className="w-72 max-w-full" />
        <div className="flex flex-wrap items-center gap-2">
          <SkeletonBlock className="h-7 w-28 rounded-full" />
          <SkeletonBlock className="h-7 w-36 rounded-full" />
        </div>
      </div>
      <SkeletonBlock className="h-14 w-full" />
      <div aria-hidden="true" className="grid gap-4 md:grid-cols-2">
        <SkeletonCard lines={2} />
        <SkeletonCard lines={2} />
      </div>
      {[3, 2].map((rows, s) => (
        <div key={s} aria-hidden="true" className="flex flex-col gap-3">
          <SkeletonBlock className="h-7 w-40" />
          {Array.from({ length: rows }, (_, i) => (
            <SkeletonBlock key={i} className="h-14 w-full" />
          ))}
        </div>
      ))}
    </SkeletonPage>
  );
}
