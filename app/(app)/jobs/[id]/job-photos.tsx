import { HelpTip } from "@/components/help";
import { PHOTO_BUCKET, PHOTO_STAGES, PHOTO_STAGE_LABELS, canDeletePhotos, canTakePhotos, type PhotoStage } from "@/lib/jobs/photos";
import type { Role } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { PhotoCamera, PhotoGrid, type PhotoView } from "./job-photos-client";

function formatTaken(iso: string) {
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Australia/Brisbane",
  }).format(new Date(iso));
}

/** Install photos for a job (G13): a big camera button, then a grid of thumbnails. Every role can see them. */
export async function JobPhotos({ jobId, shopId, role }: { jobId: string; shopId: string; role: Role }) {
  const supabase = await createClient();
  const { data: rows } = await supabase.from("job_photos").select("id, stage, note, path, created_at").eq("job_id", jobId).order("created_at");
  const photos = rows ?? [];
  const signed = photos.length ? ((await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(photos.map((p) => p.path), 60 * 60)).data ?? []) : [];
  const urlByPath = new Map(signed.flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl] as const] : [])));
  const views: PhotoView[] = photos.flatMap((p) => {
    const url = urlByPath.get(p.path);
    const stage = (PHOTO_STAGES as readonly string[]).includes(p.stage) ? (p.stage as PhotoStage) : "during";
    return url ? [{ id: p.id, url, stage: PHOTO_STAGE_LABELS[stage], note: p.note, when: formatTaken(p.created_at) }] : [];
  });

  return (
    <section aria-labelledby="photos-h" className="flex flex-col gap-3">
      <div className="flex items-center gap-1.5">
        <h2 id="photos-h" className="font-heading text-xl font-bold">
          Photos
        </h2>
        <HelpTip label="job photos">
          Take before and after photos on site, and a photo of any problem. They&rsquo;re saved to the job with the date and time, so
          there&rsquo;s a record if anyone asks later.
        </HelpTip>
      </div>
      {canTakePhotos(role) ? <PhotoCamera jobId={jobId} shopId={shopId} firstPhoto={views.length === 0} /> : null}
      {views.length > 0 ? (
        <PhotoGrid jobId={jobId} photos={views} canDelete={canDeletePhotos(role)} />
      ) : (
        <p className="text-muted">No photos yet.</p>
      )}
    </section>
  );
}
