import Link from "next/link";

/** Shown for any unknown URL. Neutral wording because customers opening an approval link can land here too. */
export default function NotFound() {
  return (
    <main className="page">
      <div className="card flex flex-col gap-4">
        <h1 className="page-title">We couldn&apos;t find that page</h1>
        <p>The link may be old or mistyped. If a sign shop sent you this link, ask them for a new one.</p>
        <p className="text-muted">
          Work at the shop?{" "}
          <Link href="/" className="font-semibold text-accent underline">
            Go to SignOff
          </Link>
        </p>
      </div>
    </main>
  );
}
