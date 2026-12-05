import Link from "next/link";

export default function AuthErrorPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-6 py-16">
      <h1 className="font-heading text-3xl font-bold">That sign-in link didn&apos;t work</h1>
      <p>
        Links expire after a short time and can only be used once. Open the newest email, or ask
        for a new link.
      </p>
      <Link href="/login" className="btn-primary self-start">
        Get a new link
      </Link>
    </main>
  );
}
