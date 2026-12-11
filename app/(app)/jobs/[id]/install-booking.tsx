"use client";

import { CalendarDays } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { HelpTip } from "@/components/help";
import { longDayLabel } from "@/lib/installs/calendar";
import { bookInstall } from "./install-actions";

/**
 * The install day on the job page (G12). Owner/office pick a date or clear it; everyone else sees it read-only.
 * The installer is the person the job is assigned to.
 */
export function InstallBooking({
  jobId,
  installDate,
  installer,
  canBook,
}: {
  jobId: string;
  installDate: string | null;
  installer: string | null;
  canBook: boolean;
}) {
  const [value, setValue] = useState(installDate ?? "");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const save = (date: string) =>
    startTransition(async () => {
      setError(null);
      const result = await bookInstall(jobId, date);
      if (result.ok) router.refresh();
      else setError(result.message);
    });

  const booked = installDate ? (
    <span className="rounded-full bg-sky-100 px-3 py-1 text-sm font-semibold text-sky-900 dark:bg-sky-950 dark:text-sky-200">Install {longDayLabel(installDate)}</span>
  ) : (
    <span className="text-sm text-muted">No install day booked yet</span>
  );

  if (!canBook) {
    return (
      <p className="flex flex-wrap items-center gap-2">
        <CalendarDays size={18} aria-hidden="true" />
        {booked}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          save(value);
        }}
      >
        <label htmlFor="install-date" className="inline-flex items-center gap-1.5 font-semibold">
          <CalendarDays size={18} aria-hidden="true" />
          Install day
        </label>
        <input id="install-date" type="date" value={value} onChange={(e) => setValue(e.target.value)} className="field" />
        <button type="submit" className="btn-secondary" disabled={pending || value === (installDate ?? "")}>
          {pending ? "Saving…" : "Book"}
        </button>
        {installDate ? (
          <button
            type="button"
            className="btn-secondary"
            disabled={pending}
            onClick={() => {
              setValue("");
              save("");
            }}
          >
            Clear
          </button>
        ) : null}
        <HelpTip label="Install day">
          The day the sign goes up. It shows on the{" "}
          <Link href="/installs" className="font-semibold text-accent underline">
            Installs
          </Link>{" "}
          calendar. The installer is the person in &ldquo;Assigned to&rdquo;.
        </HelpTip>
      </form>
      <p className="text-sm text-muted">
        {installDate ? `Booked for ${longDayLabel(installDate)}. ` : ""}
        {installer ? `Installer: ${installer}.` : "No installer yet: pick one in “Assigned to” under Edit job details."}
      </p>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
