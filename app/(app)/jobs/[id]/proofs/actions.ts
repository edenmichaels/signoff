"use server";

import type { Database } from "@/lib/supabase/database.types";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { friendlyDbError } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { formToObject, fieldErrors } from "@/lib/forms";
import { artworkSchema, materialSchema, mockupSchema, signItemSchema, sizeSchema } from "@/lib/proofs/schema";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/components/form";

export type ActionResult = { ok: true } | { ok: false; message: string };

async function designerContext() {
  const user = await requireShop();
  const role = user.active.role;
  if (role === "installer") throw new Error("Installers can't change proofs.");
  if (!can.seeAllJobs(role)) throw new Error("Not allowed.");
  return { user, supabase: await createClient() };
}

function refresh(jobId: string, proofId?: string) {
  revalidatePath(`/jobs/${jobId}`);
  if (proofId) revalidatePath(`/jobs/${jobId}/proofs/${proofId}`);
}

function fail(error: { message: string } | null): ActionResult {
  return { ok: false, message: friendlyDbError(error?.message) };
}

/** Starts the next revision, copying signs and materials from the latest one. */
export async function createProof(jobId: string): Promise<void> {
  const { supabase } = await designerContext();
  const { data: latest } = await supabase
    .from("proofs")
    .select("id")
    .eq("job_id", jobId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data, error } = await supabase.rpc("new_proof_revision", {
    p_job: jobId,
    p_copy_from: latest?.id ?? undefined,
  });
  if (error || !data) throw new Error(friendlyDbError(error?.message));
  refresh(jobId);
  redirect(`/jobs/${jobId}/proofs/${data}`);
}

export async function deleteDraftProof(jobId: string, proofId: string): Promise<void> {
  const { supabase } = await designerContext();
  const { error } = await supabase.from("proofs").delete().eq("id", proofId);
  if (error) throw new Error(friendlyDbError(error.message));
  refresh(jobId);
  redirect(`/jobs/${jobId}`);
}

export async function saveArtwork(
  jobId: string,
  proofId: string,
  input: z.input<typeof artworkSchema>,
): Promise<ActionResult> {
  const parsed = artworkSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "That artwork couldn't be saved." };
  const { user, supabase } = await designerContext();
  const a = parsed.data;
  if (!a.path.startsWith(`${user.active.shop.id}/`)) return { ok: false, message: "Wrong folder." };

  const { data: current } = await supabase
    .from("proofs")
    .select("artwork_width_mm, artwork_height_mm")
    .eq("id", proofId)
    .single();
  const update: Database["public"]["Tables"]["proofs"]["Update"] = {
    artwork_path: a.path,
    artwork_name: a.name,
    artwork_kind: a.kind,
    artwork_px_width: a.pxWidth,
    artwork_px_height: a.pxHeight,
    preview_path: a.previewPath,
  };
  if (!current?.artwork_width_mm && a.suggestedWidthMm && a.suggestedHeightMm) {
    update.artwork_width_mm = Math.round(a.suggestedWidthMm * 100) / 100;
    update.artwork_height_mm = Math.round(a.suggestedHeightMm * 100) / 100;
  }
  const { error } = await supabase.from("proofs").update(update).eq("id", proofId);
  if (error) return fail(error);
  refresh(jobId, proofId);
  return { ok: true };
}

export async function saveSize(jobId: string, proofId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const { user, supabase } = await designerContext();
  const values = formToObject(form);
  const parsed = sizeSchema(user.active.shop.units).safeParse(values);
  if (!parsed.success) return { ok: false, message: "Check the size.", errors: fieldErrors(parsed.error), values };
  const { error } = await supabase
    .from("proofs")
    .update({ artwork_width_mm: parsed.data.width_mm, artwork_height_mm: parsed.data.height_mm })
    .eq("id", proofId);
  if (error) return { ok: false, message: friendlyDbError(error.message), values };

  // On a sign job the first sign follows the artwork size, so the title block matches the drawing.
  // A car job's panels each have their own size, so the overall design size leaves them alone.
  const [{ data: job }, { data: first }] = await Promise.all([
    supabase.from("jobs").select("job_type").eq("id", jobId).maybeSingle(),
    supabase.from("sign_items").select("id").eq("proof_id", proofId).order("sort").limit(1).maybeSingle(),
  ]);
  if (job?.job_type !== "vehicle") {
    if (first) {
      await supabase.from("sign_items").update(parsed.data).eq("id", first.id);
    } else {
      await supabase.from("sign_items").insert({
        shop_id: user.active.shop.id,
        proof_id: proofId,
        name: "Sign 1",
        ...parsed.data,
      });
    }
  }
  refresh(jobId, proofId);
  return { ok: true, message: "Size saved." };
}

export async function saveSignItem(
  jobId: string,
  proofId: string,
  itemId: string | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const { user, supabase } = await designerContext();
  const values = formToObject(form);
  const parsed = signItemSchema(user.active.shop.units).safeParse(values);
  if (!parsed.success) return { ok: false, message: "Check the sign details.", errors: fieldErrors(parsed.error), values };
  if (itemId) {
    const { error } = await supabase.from("sign_items").update(parsed.data).eq("id", itemId);
    if (error) return { ok: false, message: friendlyDbError(error.message), values };
  } else {
    const { count } = await supabase.from("sign_items").select("id", { count: "exact", head: true }).eq("proof_id", proofId);
    const { error } = await supabase
      .from("sign_items")
      .insert({ ...parsed.data, shop_id: user.active.shop.id, proof_id: proofId, sort: count ?? 0 });
    if (error) return { ok: false, message: friendlyDbError(error.message), values };
  }
  refresh(jobId, proofId);
  return { ok: true, message: itemId ? "Sign saved." : "Sign added." };
}

export async function deleteSignItem(jobId: string, proofId: string, itemId: string): Promise<ActionResult> {
  const { supabase } = await designerContext();
  const { error } = await supabase.from("sign_items").delete().eq("id", itemId);
  if (error) return fail(error);
  refresh(jobId, proofId);
  return { ok: true };
}

export async function addMaterial(
  jobId: string,
  proofId: string,
  itemId: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const { user, supabase } = await designerContext();
  const values = formToObject(form);
  if (values.product_id && !values.material_name?.trim()) {
    // Picked from the product list: use the product's name.
    const { data: product } = await supabase.from("products").select("name").eq("id", values.product_id).maybeSingle();
    if (product) values.material_name = product.name;
  }
  const parsed = materialSchema.safeParse(values);
  if (!parsed.success) return { ok: false, message: "Check the material.", errors: fieldErrors(parsed.error), values };
  const { error } = await supabase
    .from("sign_item_materials")
    .insert({ ...parsed.data, shop_id: user.active.shop.id, sign_item_id: itemId });
  if (error) return { ok: false, message: friendlyDbError(error.message), values };
  refresh(jobId, proofId);
  return { ok: true, message: "Material added." };
}

export async function deleteMaterial(jobId: string, proofId: string, materialId: string): Promise<ActionResult> {
  const { supabase } = await designerContext();
  const { error } = await supabase.from("sign_item_materials").delete().eq("id", materialId);
  if (error) return fail(error);
  refresh(jobId, proofId);
  return { ok: true };
}

export async function saveMockup(
  jobId: string,
  proofId: string,
  photoPath: string | null,
  placement: z.input<typeof mockupSchema> | null,
): Promise<ActionResult> {
  const { user, supabase } = await designerContext();
  if (photoPath && !photoPath.startsWith(`${user.active.shop.id}/`)) return { ok: false, message: "Wrong folder." };
  const parsedPlacement = placement ? mockupSchema.safeParse(placement) : null;
  if (parsedPlacement && !parsedPlacement.success) return { ok: false, message: "That position doesn't look right." };
  const { error } = await supabase
    .from("proofs")
    .update({ mockup_photo_path: photoPath, mockup_placement: parsedPlacement?.data ?? null })
    .eq("id", proofId);
  if (error) return fail(error);
  refresh(jobId, proofId);
  return { ok: true };
}

export async function savePlacement(
  jobId: string,
  proofId: string,
  placement: z.input<typeof mockupSchema>,
): Promise<ActionResult> {
  const { supabase } = await designerContext();
  const parsed = mockupSchema.safeParse(placement);
  if (!parsed.success) return { ok: false, message: "That position doesn't look right." };
  const { error } = await supabase.from("proofs").update({ mockup_placement: parsed.data }).eq("id", proofId);
  if (error) return fail(error);
  refresh(jobId, proofId);
  return { ok: true };
}

export async function savePdfPath(jobId: string, proofId: string, path: string): Promise<ActionResult> {
  const { user, supabase } = await designerContext();
  if (!path.startsWith(`${user.active.shop.id}/`)) return { ok: false, message: "Wrong folder." };
  const { error } = await supabase.from("proofs").update({ pdf_path: path }).eq("id", proofId);
  if (error) return fail(error);
  refresh(jobId, proofId);
  return { ok: true };
}
