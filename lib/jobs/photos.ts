import type { Role } from "@/lib/shops/roles";

/** Install photos (G13) and the customer's on-site sign-off (N1). Pure helpers, no browser or database. */

export const PHOTO_BUCKET = "job-photos";
export const PHOTO_STAGES = ["before", "during", "after", "problem"] as const;
export type PhotoStage = (typeof PHOTO_STAGES)[number];
export const PHOTO_STAGE_LABELS: Record<PhotoStage, string> = { before: "Before", during: "During", after: "After", problem: "Problem" };

/** Phone photos are shrunk to this many pixels on the long side, saved as JPEG at this quality (about 300-600 KB). */
export const PHOTO_MAX_EDGE = 2000;
export const PHOTO_JPEG_QUALITY = 0.8;

/** The id of the hidden camera input, so the installer's bottom bar can open the same camera. */
export const PHOTO_INPUT_ID = "job-photo-camera";

/** Owner, office and installers take photos and record the sign-off. Only owner and office delete them. */
export const canTakePhotos = (r: Role) => r === "owner" || r === "office" || r === "installer";
export const canDeletePhotos = (r: Role) => r === "owner" || r === "office";

/**
 * The size to draw a photo at so its long side is at most `maxEdge`, keeping its shape.
 * Small photos are never enlarged. Always at least 1 × 1.
 */
export function shrinkSize(width: number, height: number, maxEdge = PHOTO_MAX_EDGE): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) return { width: 1, height: 1 };
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Where a file for this job goes in the bucket: <shop_id>/<job_id>/<name>. */
export function jobFilePath(shopId: string, jobId: string, name: string): string {
  return `${shopId}/${jobId}/${name}`;
}

/** True when a path the browser sent is a file of this shop's job, of the right type, with no tricks like "..". */
export function isJobFilePath(path: string, shopId: string, jobId: string, ext: "jpg" | "png"): boolean {
  const prefix = `${shopId}/${jobId}/`;
  if (!path.startsWith(prefix)) return false;
  return new RegExp(`^[A-Za-z0-9-]+\\.${ext}$`).test(path.slice(prefix.length));
}

/** The words the customer signs under. */
export function signoffStatement(revision: string | null): string {
  return revision ? `Installed as per approved proof Rev ${revision}` : "Installed as per the job sheet";
}
