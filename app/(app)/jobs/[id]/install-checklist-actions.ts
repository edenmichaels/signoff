"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { friendlyDbError } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { checklistItems, tickItem } from "@/lib/installs/checklist";
import { createClient } from "@/lib/supabase/server";

export type ChecklistResult = { ok: true } | { ok: false; message: string };

const jobIdSchema = z.uuid();
const BAD_LINK = "This job link isn't right. Go back to Jobs and open the job again.";

function refresh(jobId: string) {
  revalidatePath(`/jobs/${jobId}`);
  revalidatePath("/installs");
  revalidatePath("/dashboard");
}

/** Ticks or unticks one item. Makes the job's checklist from the default list the first time. */
export async function tickInstallItem(jobId: string, index: number, done: boolean): Promise<ChecklistResult> {
  if (!jobIdSchema.safeParse(jobId).success) return { ok: false, message: BAD_LINK };
  const { active } = await requireShop();
  if (active.role === "designer") return { ok: false, message: "Only installers and the office can tick the install checklist." };
  const supabase = await createClient();
  const { data: row, error: readError } = await supabase.from("install_checklists").select("id, items").eq("job_id", jobId).maybeSingle();
  if (readError) return { ok: false, message: friendlyDbError(readError.message) };

  let items;
  try {
    items = tickItem(checklistItems(row?.items), index, done, new Date());
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const { error } = row
    ? await supabase.from("install_checklists").update({ items }).eq("id", row.id)
    : await supabase.from("install_checklists").insert({ shop_id: active.shop.id, job_id: jobId, items });
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  refresh(jobId);
  return { ok: true };
}

/** Every item ticked and an After photo taken: the install is done and the job moves to Installed. */
export async function finishInstall(jobId: string): Promise<ChecklistResult> {
  if (!jobIdSchema.safeParse(jobId).success) return { ok: false, message: BAD_LINK };
  await requireShop();
  const supabase = await createClient();
  const { error } = await supabase.rpc("finish_install", { p_job: jobId });
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  refresh(jobId);
  return { ok: true };
}

/** Owner/office open a finished install again, e.g. when something was missed. */
export async function reopenInstall(jobId: string): Promise<ChecklistResult> {
  if (!jobIdSchema.safeParse(jobId).success) return { ok: false, message: BAD_LINK };
  await requireShop();
  const supabase = await createClient();
  const { error } = await supabase.rpc("reopen_install", { p_job: jobId });
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  refresh(jobId);
  return { ok: true };
}
