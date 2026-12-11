"use client";

import { useState, type FormEvent } from "react";
import { RequiredLegend } from "@/components/help";
import { loginSchema } from "@/lib/auth/login-schema";
import { createClient } from "@/lib/supabase/client";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent"; email: string }
  | { kind: "error"; message: string };

export function LoginForm({ next }: { next: string }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({ email: form.get("email") ?? "" });
    if (!parsed.success) {
      setStatus({ kind: "error", message: parsed.error.issues[0]?.message ?? "Check your email." });
      return;
    }

    setStatus({ kind: "sending" });
    const callback = new URL("/auth/callback", window.location.origin);
    callback.searchParams.set("next", next);

    const { error } = await createClient().auth.signInWithOtp({
      email: parsed.data.email,
      options: { emailRedirectTo: callback.toString() },
    });

    if (error) {
      const tooMany = error.status === 429 || /rate limit|security purposes/i.test(error.message);
      setStatus({
        kind: "error",
        message: tooMany
          ? "Too many sign-in emails have been sent recently. Try again in an hour, or use the newest link already in your inbox."
          : "We couldn't send the link. Wait a minute and try again.",
      });
      return;
    }
    setStatus({ kind: "sent", email: parsed.data.email });
  }

  if (status.kind === "sent") {
    return (
      <div role="status" className="rounded-lg border border-line bg-surface p-4">
        <p className="font-semibold">Check your email</p>
        <p className="text-muted">
          We sent a sign-in link to {status.email}. Open it on this device.
        </p>
        <p className="text-muted">Can&apos;t see it? Check your junk or spam folder.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <RequiredLegend />
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="font-semibold">
          Email address
          <span aria-hidden="true" className="text-accent">
            {" "}
            *
          </span>
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          aria-invalid={status.kind === "error"}
          aria-describedby={status.kind === "error" ? "email-error" : undefined}
          className="field"
        />
        {status.kind === "error" && (
          <p id="email-error" role="alert" className="text-sm font-semibold text-danger">
            {status.message}
          </p>
        )}
      </div>
      <button type="submit" className="btn-primary" disabled={status.kind === "sending"}>
        {status.kind === "sending" ? "Sending…" : "Email me a sign-in link"}
      </button>
    </form>
  );
}
