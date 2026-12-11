import type { ReactNode } from "react";

/** A grey placeholder block with a gentle pulse. Size it with className (h-*, w-*). */
export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-stone-200 dark:bg-stone-700 motion-reduce:animate-none ${className}`} />;
}

/** Wraps a loading layout: announces "Loading…" to screen readers once, hides the grey blocks from them. */
export function SkeletonPage({ className = "page", children }: { className?: string; children: ReactNode }) {
  return (
    <main className={className} role="status" aria-busy="true">
      <span className="sr-only">Loading…</span>
      {children}
    </main>
  );
}

/** A page heading placeholder, the same height as .page-title. */
export function SkeletonTitle({ className = "w-56" }: { className?: string }) {
  return <SkeletonBlock className={`h-9 ${className}`} />;
}

/** A few lines of text, the last one shorter. */
export function SkeletonLines({ lines = 2 }: { lines?: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      {Array.from({ length: lines }, (_, i) => (
        <SkeletonBlock key={i} className={`h-4 ${i === lines - 1 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}

/** A white card with a heading and some text lines. */
export function SkeletonCard({ lines = 2 }: { lines?: number }) {
  return (
    <div aria-hidden="true" className="card flex flex-col gap-3">
      <SkeletonBlock className="h-6 w-40" />
      <SkeletonLines lines={lines} />
    </div>
  );
}

/** Page title, then a list of rows (customers, materials, suppliers, orders). */
export function SkeletonListPage({ className = "page", rows = 6, action = true }: { className?: string; rows?: number; action?: boolean }) {
  return (
    <SkeletonPage className={className}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SkeletonTitle />
        {action ? <SkeletonBlock className="h-11 w-32" /> : null}
      </div>
      <SkeletonBlock className="h-11 w-full max-w-md" />
      <div aria-hidden="true" className="flex flex-col gap-2">
        {Array.from({ length: rows }, (_, i) => (
          <SkeletonBlock key={i} className="h-12 w-full" />
        ))}
      </div>
    </SkeletonPage>
  );
}

/** Page title, then labelled fields and a save button (new/edit forms). */
export function SkeletonFormPage({ className = "page max-w-2xl", fields = 5 }: { className?: string; fields?: number }) {
  return (
    <SkeletonPage className={className}>
      <SkeletonTitle />
      <div aria-hidden="true" className="flex flex-col gap-4">
        {Array.from({ length: fields }, (_, i) => (
          <div key={i} className="flex flex-col gap-1">
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-11 w-full" />
          </div>
        ))}
        <SkeletonBlock className="h-11 w-36" />
      </div>
    </SkeletonPage>
  );
}
