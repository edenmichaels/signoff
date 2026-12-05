import { Suspense } from "react";
import { signOut } from "@/app/actions";
import { createClient } from "@/lib/supabase/server";

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between border-b border-line bg-white px-6 py-3">
        <p className="font-heading text-xl font-bold">
          Sign<span className="text-accent">Off</span>
        </p>
        <form action={signOut}>
          <button type="submit" className="btn-secondary">
            Sign out
          </button>
        </form>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3 px-6 py-12">
        <h1 className="font-heading text-3xl font-bold">You&apos;re signed in</h1>
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <SignedInAs />
        </Suspense>
      </main>
    </div>
  );
}

/** Reads the login session, so it loads after the rest of the page. */
async function SignedInAs() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = typeof data?.claims?.email === "string" ? data.claims.email : "you";
  return <p className="text-muted">Signed in as {email}. The jobs board arrives in Phase 1.</p>;
}
