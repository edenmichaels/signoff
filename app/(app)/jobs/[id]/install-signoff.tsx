import { HelpTip } from "@/components/help";
import { formatRecordTime } from "@/lib/approval/record-pdf";
import { PHOTO_BUCKET, canDeletePhotos, canTakePhotos, signoffStatement } from "@/lib/jobs/photos";
import type { Role } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { RemoveSignoffButton, SignoffPad } from "./install-signoff-pad";

export type InstallSignoffInfo = { name: string; at: string; revision: string | null; signatureUrl: string | null };

/** The customer's sign-off of this job's install, with a link to the signature picture (valid for an hour). */
export async function getInstallSignoff(jobId: string): Promise<InstallSignoffInfo | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("install_signoffs")
    .select("signed_name, signed_at, signature_path, proof:proofs(revision)")
    .eq("job_id", jobId)
    .maybeSingle();
  if (!data) return null;
  const { data: signed } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrl(data.signature_path, 60 * 60);
  return { name: data.signed_name, at: data.signed_at, revision: data.proof?.revision ?? null, signatureUrl: signed?.signedUrl ?? null };
}

/** On-site sign-off (N1): the customer types their name and signs with a finger on the installer's phone. */
export function InstallSignoff({
  jobId,
  shopId,
  role,
  signoff,
  approvedRevision,
}: {
  jobId: string;
  shopId: string;
  role: Role;
  signoff: InstallSignoffInfo | null;
  /** The approved proof's letter, or null if none is approved yet. */
  approvedRevision: string | null;
}) {
  return (
    <section aria-labelledby="signoff-h" className="flex flex-col gap-3">
      <div className="flex items-center gap-1.5">
        <h2 id="signoff-h" className="font-heading text-xl font-bold">
          Customer sign-off
        </h2>
        <HelpTip label="customer sign-off">
          When the install is finished, hand the phone to the customer to sign. It goes on the approval record, so there&rsquo;s proof the
          job was installed as approved.
        </HelpTip>
      </div>
      {signoff ? (
        <div className="card flex flex-col gap-2">
          <p className="font-semibold">✓ {signoffStatement(signoff.revision)}</p>
          <p>
            Signed by <span className="font-semibold">{signoff.name}</span>, {formatRecordTime(signoff.at)}
          </p>
          {signoff.signatureUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={signoff.signatureUrl} alt={`Signature of ${signoff.name}`} className="max-h-32 w-auto self-start rounded-lg border border-line" />
          ) : null}
          {canDeletePhotos(role) ? <RemoveSignoffButton jobId={jobId} /> : null}
        </div>
      ) : canTakePhotos(role) ? (
        <SignoffPad jobId={jobId} shopId={shopId} statement={signoffStatement(approvedRevision)} />
      ) : (
        <p className="text-muted">Not signed off yet. The installer gets the customer to sign on site.</p>
      )}
    </section>
  );
}
