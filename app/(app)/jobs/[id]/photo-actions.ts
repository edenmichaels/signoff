"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { friendlyDbError } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { PHOTO_BUCKET, PHOTO_STAGES, PHOTO_STAGE_LABELS, canDeletePhotos, canTakePhotos, isJobFilePath } from "@/lib/jobs/photos";
import type { Role } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

export type PhotoResult = { ok: true; message: string } | { ok: false; message: string };

const BAD_LINK = "This job link isn't right. Go back to Jobs and open the job again.";
const NO_ROLE = "Your role can't add photos or sign-offs. Ask the shop owner.";
const ONLY_OFFICE = "Only the owner or office can delete this.";

const photoSchema = z.object({
  jobId: z.uuid(),
  stage: z.enum(PHOTO_STAGES),
  note: z.string().trim().max(500, "Keep the note under 500 characters.").optional(),
  path: z.string().min(1),
});

const signoffSchema = z.object({
  jobId: z.uuid(),
  name: z.string().trim().min(1, "Ask the customer to type their name.").max(120, "That name is too long."),
  path: z.string().min(1),
});

/** The signed-in shop, checked against the role and the job (installers only reach jobs assigned to them). */
async function jobContext(jobId: string, allowed: (role: Role) => boolean, roleMessage: string) {
  const { active } = await requireShop();
  if (!allowed(active.role)) return { ok: false, message: roleMessage } as const;
  const supabase = await createClient();
  const { data: job } = await supabase.from("jobs").select("id").eq("id", jobId).maybeSingle();
  if (!job) return { ok: false, message: "That job wasn't found. Reload the page and try again." } as const;
  return { ok: true, shopId: active.shop.id, supabase } as const;
}

/** Saves a photo the browser has already uploaded to <shop>/<job>/<uuid>.jpg. */
export async function savePhoto(input: { jobId: string; stage: string; note?: string; path: string }): Promise<PhotoResult> {
  const parsed = photoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? BAD_LINK };
  const { jobId, stage, note, path } = parsed.data;
  const ctx = await jobContext(jobId, canTakePhotos, NO_ROLE);
  if (!ctx.ok) return ctx;
  if (!isJobFilePath(path, ctx.shopId, jobId, "jpg")) return { ok: false, message: "The photo didn't upload properly. Take it again." };

  const { error } = await ctx.supabase.from("job_photos").insert({ shop_id: ctx.shopId, job_id: jobId, stage, note: note || null, path });
  if (error) {
    await ctx.supabase.storage.from(PHOTO_BUCKET).remove([path]);
    return { ok: false, message: friendlyDbError(error.message) };
  }
  revalidatePath(`/jobs/${jobId}`);
  return { ok: true, message: `Saved as a ${PHOTO_STAGE_LABELS[stage]} photo.` };
}

/** Deletes a photo and its file. Owner and office only. */
export async function deletePhoto(jobId: string, photoId: string): Promise<PhotoResult> {
  const ids = z.object({ jobId: z.uuid(), photoId: z.uuid() }).safeParse({ jobId, photoId });
  if (!ids.success) return { ok: false, message: BAD_LINK };
  const ctx = await jobContext(ids.data.jobId, canDeletePhotos, ONLY_OFFICE);
  if (!ctx.ok) return ctx;
  const { data, error } = await ctx.supabase.from("job_photos").delete().eq("id", ids.data.photoId).eq("job_id", ids.data.jobId).select("path");
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  if (!data.length) return { ok: false, message: "That photo was already deleted. Reload the page." };
  await ctx.supabase.storage.from(PHOTO_BUCKET).remove(data.map((p) => p.path));
  revalidatePath(`/jobs/${ids.data.jobId}`);
  return { ok: true, message: "Photo deleted." };
}

/** Records the customer's sign-off of the install against the approved proof, if there is one. */
export async function saveInstallSignoff(input: { jobId: string; name: string; path: string }): Promise<PhotoResult> {
  const parsed = signoffSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? BAD_LINK };
  const { jobId, name, path } = parsed.data;
  const ctx = await jobContext(jobId, canTakePhotos, NO_ROLE);
  if (!ctx.ok) return ctx;
  if (!isJobFilePath(path, ctx.shopId, jobId, "png")) return { ok: false, message: "The signature didn't upload properly. Try again." };

  const { data: proof } = await ctx.supabase.from("proofs").select("id").eq("job_id", jobId).eq("status", "approved").maybeSingle();
  const { error } = await ctx.supabase
    .from("install_signoffs")
    .insert({ shop_id: ctx.shopId, job_id: jobId, signed_name: name, signature_path: path, proof_id: proof?.id ?? null });
  if (error) {
    await ctx.supabase.storage.from(PHOTO_BUCKET).remove([path]);
    if (/duplicate key/i.test(error.message)) return { ok: false, message: "This job is already signed off. Reload the page to see it." };
    return { ok: false, message: friendlyDbError(error.message) };
  }
  revalidatePath(`/jobs/${jobId}`);
  return { ok: true, message: `Signed off by ${name}.` };
}

/** Removes a sign-off done by mistake so the customer can sign again. Owner and office only. */
export async function deleteInstallSignoff(jobId: string): Promise<PhotoResult> {
  const id = z.uuid().safeParse(jobId);
  if (!id.success) return { ok: false, message: BAD_LINK };
  const ctx = await jobContext(id.data, canDeletePhotos, ONLY_OFFICE);
  if (!ctx.ok) return ctx;
  const { data, error } = await ctx.supabase.from("install_signoffs").delete().eq("job_id", id.data).select("signature_path");
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  if (!data.length) return { ok: false, message: "That sign-off was already removed. Reload the page." };
  await ctx.supabase.storage.from(PHOTO_BUCKET).remove(data.map((s) => s.signature_path));
  revalidatePath(`/jobs/${id.data}`);
  return { ok: true, message: "Sign-off removed." };
}
