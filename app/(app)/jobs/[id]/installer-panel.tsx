import type { ReactNode } from "react";
import { Camera, FileCheck, MapPin, Navigation, Phone } from "lucide-react";
import { mapsUrl } from "@/lib/jobs/maps";
import { PHOTO_INPUT_ID } from "@/lib/jobs/photos";

/**
 * Big one-tap buttons for installers on site (research gap G10). Never shows prices.
 * On phones the buttons sit in a bar at the bottom, in reach of one thumb (2.4); on bigger screens they stay in the card.
 */
export function InstallerPanel({
  proofUrl,
  siteAddress,
  phone,
  jobSheet,
  takePhoto = false,
}: {
  proofUrl: string | null;
  siteAddress: string | null;
  phone: string | null;
  jobSheet: ReactNode;
  /** Shows "Take photo" in the phone bar. Only when the page also shows the job photos, whose camera it opens. */
  takePhoto?: boolean;
}) {
  const directions = mapsUrl(siteAddress);
  const tel = phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : null;
  const big = "min-h-14 w-full text-lg";
  const cell = "min-h-14 w-full flex-col gap-0.5 px-1 text-sm";
  return (
    <>
      <section aria-label="On site" className="card flex flex-col gap-3">
        {siteAddress ? (
          <p className="flex items-start gap-2 text-lg font-semibold">
            <MapPin size={20} aria-hidden="true" className="mt-1 shrink-0" />
            {siteAddress}
          </p>
        ) : null}
        <div className="hidden flex-col gap-3 md:flex">
          {proofUrl ? (
            <a href={proofUrl} target="_blank" rel="noopener noreferrer" className={`btn-primary ${big}`}>
              Open approved proof
            </a>
          ) : null}
          {directions ? (
            <a href={directions} target="_blank" rel="noopener noreferrer" className={`btn-secondary ${big}`}>
              Directions
            </a>
          ) : null}
          {tel ? (
            <a href={tel} className={`btn-secondary ${big}`}>
              Call customer {phone}
            </a>
          ) : null}
        </div>
        {proofUrl ? null : <p className="rounded-lg bg-stone-100 px-4 py-3 text-center font-semibold text-muted dark:bg-stone-800">No approved proof yet</p>}
        {directions ? null : <p className="text-center text-muted">No site address for directions.</p>}
        {jobSheet}
      </section>
      {proofUrl || directions || tel || takePhoto ? (
        <nav
          aria-label="On-site actions"
          className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 grid auto-cols-fr grid-flow-col gap-1 border-t border-line bg-surface p-1 md:hidden"
        >
          {proofUrl ? (
            <a href={proofUrl} target="_blank" rel="noopener noreferrer" className={`btn-primary ${cell}`}>
              <FileCheck size={20} aria-hidden="true" />
              Proof
            </a>
          ) : null}
          {directions ? (
            <a href={directions} target="_blank" rel="noopener noreferrer" className={`btn-secondary ${cell}`}>
              <Navigation size={20} aria-hidden="true" />
              Directions
            </a>
          ) : null}
          {tel ? (
            <a href={tel} className={`btn-secondary ${cell}`}>
              <Phone size={20} aria-hidden="true" />
              Call
            </a>
          ) : null}
          {takePhoto ? (
            <label htmlFor={PHOTO_INPUT_ID} className={`btn-secondary cursor-pointer ${cell}`}>
              <Camera size={20} aria-hidden="true" />
              Take photo
            </label>
          ) : null}
        </nav>
      ) : null}
    </>
  );
}

/** Room at the end of the job page so the installer's bottom bar never covers the last thing on it (phones only). */
export function InstallerBarSpacer() {
  return <div aria-hidden="true" className="h-20 md:hidden" />;
}
