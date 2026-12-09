"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { buildMaterialList, type ItemForCalc, type ProductForCalc } from "@/lib/calc/material-list";
import { friendlyDbError } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

export type MaterialsResult = { ok: boolean; message: string; notes?: string[] };

const uuid = z.uuid();

async function officeContext(jobId: string) {
  if (!uuid.safeParse(jobId).success) throw new Error("Bad job.");
  const user = await requireShop();
  if (!can.manageMaterials(user.active.role)) throw new Error("Only the owner or office can do that.");
  return { user, supabase: await createClient() };
}

/**
 * Works out the job's materials from its approved proof (or the latest proof if none is approved yet).
 * Lines already on an order are kept; everything else is replaced with the new figures.
 */
export async function workOutMaterials(jobId: string): Promise<MaterialsResult> {
  const { user, supabase } = await officeContext(jobId);
  const { data: proofs } = await supabase
    .from("proofs")
    .select("id, revision, status, created_at, sign_items(name, width_mm, height_mm, qty, sign_item_materials(product_id, coverage, coverage_pct))")
    .eq("job_id", jobId)
    .neq("status", "superseded")
    .order("created_at", { ascending: false });
  const proof = proofs?.find((p) => p.status === "approved") ?? proofs?.[0];
  if (!proof) return { ok: false, message: "This job has no proof yet. Add the signs and their materials on a proof first." };

  const items: ItemForCalc[] = proof.sign_items.map((i) => ({
    name: i.name,
    widthMm: Number(i.width_mm),
    heightMm: Number(i.height_mm),
    qty: i.qty,
    materials: i.sign_item_materials.map((m) => ({
      productId: m.product_id,
      coverage: m.coverage,
      coveragePct: m.coverage_pct === null ? null : Number(m.coverage_pct),
    })),
  }));
  const ids = [...new Set(items.flatMap((i) => i.materials.map((m) => m.productId)).filter((x): x is string => Boolean(x)))];
  if (ids.length === 0) {
    return { ok: false, message: `None of the materials on Rev ${proof.revision} are from your product list. Pick them from the list on the proof.` };
  }
  const { data: products } = await supabase
    .from("products")
    .select("id, name, price_unit, roll_width_mm, roll_length_m, sheet_w_mm, sheet_h_mm, length_mm, category:material_categories(sold_by, default_waste_pct)")
    .in("id", ids);
  const forCalc: ProductForCalc[] = (products ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    soldBy: p.category?.sold_by ?? "unit",
    priceUnit: p.price_unit,
    wastePct: Number(p.category?.default_waste_pct ?? 0),
    rollWidthMm: p.roll_width_mm === null ? null : Number(p.roll_width_mm),
    rollLengthM: p.roll_length_m === null ? null : Number(p.roll_length_m),
    sheetWMm: p.sheet_w_mm === null ? null : Number(p.sheet_w_mm),
    sheetHMm: p.sheet_h_mm === null ? null : Number(p.sheet_h_mm),
    lengthMm: p.length_mm === null ? null : Number(p.length_mm),
  }));
  const { lines, notes } = buildMaterialList(items, forCalc, { kerfMm: Number(user.active.shop.kerf_mm) });

  const { data: existing } = await supabase.from("job_materials").select("id, product_id, order_line_id").eq("job_id", jobId);
  const ordered = new Set((existing ?? []).filter((e) => e.order_line_id).map((e) => e.product_id));
  const unordered = (existing ?? []).filter((e) => !e.order_line_id).map((e) => e.id);
  if (unordered.length) {
    const { error } = await supabase.from("job_materials").delete().in("id", unordered);
    if (error) return { ok: false, message: friendlyDbError(error.message) };
  }
  const fresh = lines.filter((l) => !ordered.has(l.productId) && l.qty > 0);
  if (fresh.length) {
    const { error } = await supabase.from("job_materials").insert(
      fresh.map((l) => ({
        shop_id: user.active.shop.id,
        job_id: jobId,
        proof_id: proof.id,
        product_id: l.productId,
        qty: l.qty,
        unit: l.unit,
        note: l.note,
      })),
    );
    if (error) return { ok: false, message: friendlyDbError(error.message) };
  }
  const skipped = lines.length - fresh.length;
  if (skipped) notes.push(`${skipped} material${skipped === 1 ? " is" : "s are"} already on an order, so left as they were.`);
  revalidatePath(`/jobs/${jobId}`);
  const source = proof.status === "approved" ? `approved Rev ${proof.revision}` : `Rev ${proof.revision} (not approved yet)`;
  return { ok: true, message: `Worked out from ${source}.`, notes };
}

export async function setInRack(jobId: string, jobMaterialId: string, inRack: boolean): Promise<void> {
  const { supabase } = await officeContext(jobId);
  await supabase.from("job_materials").update({ in_rack: inRack }).eq("id", jobMaterialId).is("order_line_id", null);
  revalidatePath(`/jobs/${jobId}`);
}

export async function addToOrders(jobId: string): Promise<MaterialsResult> {
  const { supabase } = await officeContext(jobId);
  const { data, error } = await supabase.rpc("add_job_to_draft_orders", { p_job: jobId });
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath(`/jobs/${jobId}`);
  revalidatePath("/orders");
  const n = data ?? 0;
  return n
    ? { ok: true, message: `${n} material${n === 1 ? "" : "s"} added to orders. Open Orders to send them.` }
    : { ok: true, message: "Nothing to order: everything is in the rack or already ordered." };
}
