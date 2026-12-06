"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { friendlyDbError, parseForm } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { jobSchema } from "@/lib/jobs/schema";
import { canMoveJob, isJobStatus } from "@/lib/jobs/status";
import { createClient } from "@/lib/supabase/server";

export async function createJob(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(jobSchema, form);
  if (parsed.error) return parsed.error;
  const { active } = await requireShop();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jobs")
    .insert({ ...parsed.data, shop_id: active.shop.id })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: friendlyDbError(error?.message) };
  revalidatePath("/jobs");
  redirect(`/jobs/${data.id}`);
}

export async function updateJob(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(jobSchema, form);
  if (parsed.error) return parsed.error;
  const supabase = await createClient();
  const { error } = await supabase.from("jobs").update(parsed.data).eq("id", id);
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath(`/jobs/${id}`);
  revalidatePath("/jobs");
  return { ok: true, message: "Saved." };
}

export type MoveJobResult = { ok: true } | { ok: false; message: string };

export async function moveJob(jobId: string, to: string): Promise<MoveJobResult> {
  if (!isJobStatus(to)) return { ok: false, message: "Unknown column." };
  await requireShop();
  const supabase = await createClient();
  const { data: job } = await supabase.from("jobs").select("id, status").eq("id", jobId).maybeSingle();
  if (!job) return { ok: false, message: "That job wasn't found." };

  const { data: hasApprovedProof } = await supabase.rpc("job_has_approved_proof", { p_job: jobId });
  const check = canMoveJob(job.status, to, { hasApprovedProof: Boolean(hasApprovedProof) });
  if (!check.ok) return { ok: false, message: check.reason };

  const { data: updated, error } = await supabase
    .from("jobs")
    .update({ status: to })
    .eq("id", jobId)
    .select("id");
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  if (!updated?.length) return { ok: false, message: "Your role doesn't allow moving this job." };
  revalidatePath("/jobs");
  revalidatePath(`/jobs/${jobId}`);
  return { ok: true };
}
