import type { ReactNode } from "react";
import { mapsUrl } from "@/lib/jobs/maps";

/** Big one-tap buttons at the top of the job page for installers on site (research gap G10). Never shows prices. */
export function InstallerPanel({
  proofUrl,
  siteAddress,
  phone,
  jobSheet,
}: {
  proofUrl: string | null;
  siteAddress: string | null;
  phone: string | null;
  jobSheet: ReactNode;
}) {
  const directions = mapsUrl(siteAddress);
  const big = "min-h-14 w-full text-lg";
  return (
    <section aria-label="On site" className="card flex flex-col gap-3">
      {proofUrl ? (
        <a href={proofUrl} target="_blank" rel="noopener noreferrer" className={`btn-primary ${big}`}>
          Open approved proof
        </a>
      ) : (
        <p className="rounded-lg bg-stone-100 px-4 py-3 text-center font-semibold text-muted">No approved proof yet</p>
      )}
      {directions ? (
        <a href={directions} target="_blank" rel="noopener noreferrer" className={`btn-secondary ${big}`}>
          Directions
        </a>
      ) : (
        <p className="text-center text-muted">No site address for directions.</p>
      )}
      {phone ? (
        <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={`btn-secondary ${big}`}>
          Call customer {phone}
        </a>
      ) : null}
      {jobSheet}
    </section>
  );
}
