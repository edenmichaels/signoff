"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { friendlyDbError, parseForm } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { copyQuoteLines, repeatJobTitle } from "@/lib/jobs/repeat";
import { jobSchema } from "@/lib/jobs/schema";
import { canMoveJob, isJobStatus } from "@/lib/jobs/status";
import { can } from "@/lib/shops/roles";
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

export type RepeatJobResult = { ok: true; jobId: string; warning?: string } | { ok: false; message: string };

/** A new Enquiry with the same customer, site and notes, plus a copy of the quote lines at today's Settings rates. No due date, proofs or deposit. */
export async function repeatJob(jobId: string): Promise<RepeatJobResult> {
  if (!z.uuid().safeParse(jobId).success) return { ok: false, message: "This job link isn't right. Go back to Jobs and open the job again." };
  const { active } = await requireShop();
  if (!can.createJobs(active.role)) return { ok: false, message: "Only the owner or office can repeat a job." };
  const shop = active.shop;
  const supabase = await createClient();
  const { data: old } = await supabase
    .from("jobs")
    .select("job_number, title, customer_id, site_id, notes, is_outdoor, is_curved, job_type, vehicle_make_model, vehicle_colour, vehicle_rego, wrap_coverage, quote:quotes(id)")
    .eq("id", jobId)
    .eq("shop_id", shop.id)
    .maybeSingle();
  if (!old) return { ok: false, message: "That job wasn't found. Reload the page and try again." };

  // The database gives the new job its own number, like any new job.
  const { data: made, error } = await supabase
    .from("jobs")
    .insert({
      shop_id: shop.id,
      title: repeatJobTitle(old.job_number, old.title),
      customer_id: old.customer_id,
      site_id: old.site_id,
      notes: old.notes,
      is_outdoor: old.is_outdoor,
      is_curved: old.is_curved,
      job_type: old.job_type,
      vehicle_make_model: old.vehicle_make_model,
      vehicle_colour: old.vehicle_colour,
      vehicle_rego: old.vehicle_rego,
      wrap_coverage: old.wrap_coverage,
    })
    .select("id")
    .single();
  if (error || !made) return { ok: false, message: friendlyDbError(error?.message) };
  revalidatePath("/jobs");

  const oldQuoteId = (Array.isArray(old.quote) ? old.quote[0] : old.quote)?.id;
  if (!oldQuoteId) return { ok: true, jobId: made.id };
  const failed = (message: string | undefined): RepeatJobResult => ({
    ok: true,
    jobId: made.id,
    warning: `The new job is made, but its quote lines couldn't be copied (${friendlyDbError(message)}). Add them by hand.`,
  });
  const { data: lines, error: linesError } = await supabase
    .from("quote_lines")
    .select("position, sign_type, width_mm, height_mm, qty, product_id, material_name, vinyl_m2, vinyl_product_id, labour_hours")
    .eq("quote_id", oldQuoteId);
  if (linesError) return failed(linesError.message);
  if (!lines.length) return { ok: true, jobId: made.id };

  // Same as any new quote: today's labour rate, markup and tax from Settings.
  const { data: quote, error: quoteError } = await supabase
    .from("quotes")
    .insert({ shop_id: shop.id, job_id: made.id, labour_rate_minor: shop.labour_rate_minor, markup_pct: shop.markup_pct, tax_rate: shop.tax_rate })
    .select("id")
    .single();
  if (quoteError || !quote) return failed(quoteError?.message);
  const { error: copyError } = await supabase.from("quote_lines").insert(copyQuoteLines(lines, shop.id, quote.id));
  if (copyError) return failed(copyError.message);
  return { ok: true, jobId: made.id };
}
