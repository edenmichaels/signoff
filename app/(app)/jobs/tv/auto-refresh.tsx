"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Reloads the board's data from the server every 2 minutes, so a wall screen stays current on its own. */
export function AutoRefresh({ everyMs = 120_000 }: { everyMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), everyMs);
    return () => clearInterval(timer);
  }, [router, everyMs]);
  return null;
}
