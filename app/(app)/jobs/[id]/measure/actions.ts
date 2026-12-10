"use server";

import { revalidatePath } from "next/cache";
import { friendlyDbError } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { NOTES_MAX, appendToNotes, canMeasureUp, formatSurvey, nameFromEmail, spotToMm, surveyErrors, surveySchema, type SpotInput } from "@/lib/jobs/survey";
import { createClient } from "@/lib/supabase/server";

export type SurveyResult = { ok: true } | { ok: false; message: string; errors?: Record<string, string> };

/** Adds the site measure to the end of the job notes. What's already in the notes is never changed. */
export async function saveSurvey(input: { jobId: string; spots: SpotInput[] }): Promise<SurveyResult> {
  const { active, email } = await requireShop();
  if (!canMeasureUp(active.role)) return { ok: false, message: "Only the owner, office or the job's installer can save a site measure." };
  const parsed = surveySchema.safeParse(input);
  if (!parsed.success) {
    const errors = surveyErrors(parsed.error);
    return { ok: false, message: errors.jobId ?? errors.spots ?? errors.form ?? "Check the highlighted boxes.", errors };
  }

  const units = active.shop.units;
  const block = formatSurvey(
    parsed.data.spots.map((s) => spotToMm(s, units)),
    { units, by: nameFromEmail(email), now: new Date() },
  );
  const supabase = await createClient();

  // Read, append, then only write if the notes haven't changed in the meantime, so nobody's edit is lost. One retry.
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data: job, error: readError } = await supabase
      .from("jobs")
      .select("id, notes")
      .eq("id", parsed.data.jobId)
      .eq("shop_id", active.shop.id)
      .maybeSingle();
    if (readError) return { ok: false, message: friendlyDbError(readError.message) };
    if (!job) return { ok: false, message: "That job wasn't found. Go back to Jobs and open it again." };

    const notes = appendToNotes(job.notes, block);
    if (notes.length > NOTES_MAX) {
      return { ok: false, message: `The job notes would be too long (over ${NOTES_MAX} characters). Shorten the notes on the spots, or tidy up the job notes first.` };
    }
    const update = supabase.from("jobs").update({ notes }).eq("id", job.id).eq("shop_id", active.shop.id);
    const { data, error } = await (job.notes === null ? update.is("notes", null) : update.eq("notes", job.notes)).select("id");
    if (error) return { ok: false, message: friendlyDbError(error.message) };
    if (data.length) {
      revalidatePath(`/jobs/${job.id}`);
      return { ok: true };
    }
  }
  return { ok: false, message: "Someone else changed the job notes just now. Press Save again." };
}
