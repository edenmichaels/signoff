"use client";

import Link from "next/link";

/** Friendly fallback when a page fails to load. Never shows the technical error to the user. */
export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="page">
      <div className="card flex flex-col gap-4">
        <h1 className="page-title">Something went wrong</h1>
        <p>This page didn&apos;t load. Anything you&apos;d already saved is safe. Try again, and if it keeps happening, tell the person who set up SignOff.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-primary" onClick={() => reset()}>
            Try again
          </button>
          <Link href="/jobs" className="btn-secondary">
            Back to jobs
          </Link>
        </div>
      </div>
    </main>
  );
}
