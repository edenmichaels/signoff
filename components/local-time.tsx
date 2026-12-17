"use client";

import { useSyncExternalStore } from "react";

const OPTIONS: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" };
const noSubscribe = () => () => {};

/** "6 Jan 2027, 3:30 pm" in the customer's own phone time. The server (on UTC) renders Brisbane time first, so the page never mismatches. */
export function LocalTime({ iso }: { iso: string }) {
  const d = new Date(iso);
  return useSyncExternalStore(
    noSubscribe,
    () => new Intl.DateTimeFormat("en-AU", OPTIONS).format(d),
    () => new Intl.DateTimeFormat("en-AU", { ...OPTIONS, timeZone: "Australia/Brisbane" }).format(d),
  );
}
