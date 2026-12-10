import { SkeletonBlock, SkeletonPage, SkeletonTitle } from "@/components/skeleton";

/** Matches the installs page: title + Week/Month switch, the hint, the date heading with arrows, then 7 day rows. */
export default function Loading() {
  return (
    <SkeletonPage className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SkeletonTitle className="w-36" />
        <SkeletonBlock className="h-12 w-40" />
      </div>
      <SkeletonBlock className="h-10 w-full max-w-2xl" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SkeletonBlock className="h-7 w-48" />
        <SkeletonBlock className="h-11 w-72" />
      </div>
      <div aria-hidden="true" className="flex flex-col gap-2">
        {Array.from({ length: 7 }, (_, i) => (
          <SkeletonBlock key={i} className="h-16 w-full" />
        ))}
      </div>
    </SkeletonPage>
  );
}
