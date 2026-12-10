import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { HintBar } from "@/components/help";
import { getCurrentUser } from "@/lib/data/session";
import { CreateShopForm } from "./create-shop-form";

export const metadata: Metadata = { title: "Set up your shop" };

export default function OnboardingPage() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-6 py-12">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Onboarding />
      </Suspense>
    </main>
  );
}

async function Onboarding() {
  const user = await getCurrentUser();
  if (user.active) redirect("/jobs");
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="page-title">Set up your shop</h1>
        <HintBar id="onboarding" next="You'll land on your jobs board. Add your labour rate and markup in Settings, then your first customer.">
          SignOff quotes your sign jobs, makes proofs and gets customer sign-off. You can change all of this later in Settings.
        </HintBar>
        <p className="text-muted">
          You&apos;re signed in as {user.email}. If your boss has invited you, ask them to check
          they used this email address. Otherwise, create your shop below. You&apos;ll be its owner.
        </p>
      </div>
      <CreateShopForm />
    </>
  );
}
