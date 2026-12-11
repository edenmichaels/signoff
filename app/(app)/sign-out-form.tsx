"use client";

import type { ReactNode } from "react";
import { signOut } from "@/app/actions";
import { clearOfflineCache } from "@/components/offline-support";

/** Sign-out form that also wipes the offline copies of job pages on this device. */
export function SignOutForm({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <form
      action={signOut}
      className={className}
      onSubmit={() => {
        void clearOfflineCache();
      }}
    >
      {children}
    </form>
  );
}
