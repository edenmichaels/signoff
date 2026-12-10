import { SkeletonBlock, SkeletonCard, SkeletonPage, SkeletonTitle } from "@/components/skeleton";

/** Matches the proof page: back link, title, then the proof picture beside its details. */
export default function Loading() {
  return (
    <SkeletonPage className="page max-w-6xl">
      <SkeletonBlock className="h-5 w-28" />
      <SkeletonTitle />
      <div aria-hidden="true" className="grid gap-4 md:grid-cols-[2fr_1fr]">
        <SkeletonBlock className="aspect-[4/3] w-full" />
        <div className="flex flex-col gap-4">
          <SkeletonCard lines={3} />
          <SkeletonCard lines={2} />
        </div>
      </div>
    </SkeletonPage>
  );
}
