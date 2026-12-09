"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { friendlyDbError, parseForm } from "@/lib/data/action-helpers";
import { fieldErrors, formToObject } from "@/lib/forms";
import { finderSchema, googleMapsUrl, type FoundSupplier } from "@/lib/suppliers/finder";
import { findNearbySuppliers } from "@/lib/suppliers/osm";
import { requireShop } from "@/lib/data/session";
import { productFromRow, supplierFromRow } from "@/lib/materials/csv";
import { productRow, productSchema, supplierSchema } from "@/lib/materials/schema";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

async function officeContext() {
  const user = await requireShop();
  if (!can.manageMaterials(user.active.role)) throw new Error("Only the owner or office can change materials.");
  return { shopId: user.active.shop.id, supabase: await createClient() };
}

export async function createSupplier(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(supplierSchema, form);
  if (parsed.error) return parsed.error;
  const { shopId, supabase } = await officeContext();
  const fromMap = Boolean(parsed.data.osm_id);
  const { error } = await supabase
    .from("suppliers")
    .insert({ ...parsed.data, shop_id: shopId, source: fromMap ? "directory" : "manual", favourite: fromMap });
  if (error) return { ok: false, message: friendlyDbError(error.message), values: Object.fromEntries(form) as never };
  revalidatePath("/materials", "layout");
  redirect("/materials/suppliers");
}

export async function updateSupplier(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(supplierSchema, form);
  if (parsed.error) return parsed.error;
  const { shopId, supabase } = await officeContext();
  const { osm_id: _ignored, ...rest } = parsed.data;
  void _ignored;
  const { error } = await supabase.from("suppliers").update(rest).eq("id", id).eq("shop_id", shopId);
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath("/materials", "layout");
  return { ok: true, message: "Supplier saved." };
}

export async function createProduct(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(productSchema, form);
  if (parsed.error) return parsed.error;
  const { shopId, supabase } = await officeContext();
  const { error } = await supabase.from("products").insert({ ...productRow(parsed.data), shop_id: shopId });
  if (error) return { ok: false, message: friendlyDbError(error.message), values: Object.fromEntries(form) as never };
  revalidatePath("/materials", "layout");
  redirect(`/materials?category=${parsed.data.category_id}`);
}

export async function updateProduct(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(productSchema, form);
  if (parsed.error) return parsed.error;
  const { shopId, supabase } = await officeContext();
  const { error } = await supabase.from("products").update(productRow(parsed.data)).eq("id", id).eq("shop_id", shopId);
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath("/materials", "layout");
  return { ok: true, message: "Product saved." };
}

/** Hides a product from pickers without losing it from old jobs and orders. */
export async function setProductActive(id: string, active: boolean): Promise<void> {
  const { shopId, supabase } = await officeContext();
  await supabase.from("products").update({ active }).eq("id", id).eq("shop_id", shopId);
  revalidatePath("/materials", "layout");
}

export type ImportResult = { ok: boolean; message: string; added: number; skipped: { row: number; message: string }[] };

const rowsSchema = z.array(z.record(z.string(), z.string())).max(2000, { error: "At most 2,000 rows at a time." });

/** Imports suppliers. Rows matching an existing supplier name are updated rather than doubled up. */
export async function importSuppliers(rows: Record<string, string>[]): Promise<ImportResult> {
  const parsedRows = rowsSchema.safeParse(rows);
  if (!parsedRows.success) return { ok: false, message: parsedRows.error.issues[0]?.message ?? "Bad file.", added: 0, skipped: [] };
  const { shopId, supabase } = await officeContext();
  const { data: existing } = await supabase.from("suppliers").select("id, name").eq("shop_id", shopId);
  const byName = new Map((existing ?? []).map((s) => [s.name.trim().toLowerCase(), s.id]));
  const skipped: ImportResult["skipped"] = [];
  let added = 0;
  for (const [i, row] of parsedRows.data.entries()) {
    const r = supplierFromRow(row);
    if (!r.ok) {
      skipped.push({ row: i + 2, message: r.message });
      continue;
    }
    const id = byName.get(r.data.name.trim().toLowerCase());
    const { error } = id
      ? await supabase.from("suppliers").update(r.data).eq("id", id)
      : await supabase.from("suppliers").insert({ ...r.data, shop_id: shopId });
    if (error) skipped.push({ row: i + 2, message: friendlyDbError(error.message) });
    else added++;
  }
  revalidatePath("/materials", "layout");
  return { ok: true, message: `${added} supplier${added === 1 ? "" : "s"} saved.`, added, skipped };
}

/** Imports products. A row with the same supplier and name as an existing product updates it (new price). */
export async function importProducts(rows: Record<string, string>[]): Promise<ImportResult> {
  const parsedRows = rowsSchema.safeParse(rows);
  if (!parsedRows.success) return { ok: false, message: parsedRows.error.issues[0]?.message ?? "Bad file.", added: 0, skipped: [] };
  const { shopId, supabase } = await officeContext();
  const [{ data: categories }, { data: suppliers }, { data: products }] = await Promise.all([
    supabase.from("material_categories").select("id, name").eq("shop_id", shopId),
    supabase.from("suppliers").select("id, name").eq("shop_id", shopId),
    supabase.from("products").select("id, name, supplier_id").eq("shop_id", shopId),
  ]);
  const key = (supplierId: string, name: string) => `${supplierId}|${name.trim().toLowerCase()}`;
  const existing = new Map((products ?? []).map((p) => [key(p.supplier_id, p.name), p.id]));
  const skipped: ImportResult["skipped"] = [];
  let added = 0;
  for (const [i, row] of parsedRows.data.entries()) {
    const r = productFromRow(row, categories ?? [], suppliers ?? []);
    if (!r.ok) {
      skipped.push({ row: i + 2, message: r.message });
      continue;
    }
    const id = existing.get(key(r.data.supplier_id, r.data.name));
    const { error } = id
      ? await supabase.from("products").update({ ...r.data, active: true }).eq("id", id)
      : await supabase.from("products").insert({ ...r.data, shop_id: shopId });
    if (error) skipped.push({ row: i + 2, message: friendlyDbError(error.message) });
    else added++;
  }
  revalidatePath("/materials", "layout");
  return { ok: true, message: `${added} product${added === 1 ? "" : "s"} saved.`, added, skipped };
}

export async function setFavourite(id: string, favourite: boolean): Promise<void> {
  const { shopId, supabase } = await officeContext();
  await supabase.from("suppliers").update({ favourite }).eq("id", id).eq("shop_id", shopId);
  revalidatePath("/materials", "layout");
}

export type FinderState = {
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
  results?: (FoundSupplier & { saved: boolean })[];
  googleUrl?: string;
};

export async function findSuppliers(_prev: FinderState, form: FormData): Promise<FinderState> {
  const values = formToObject(form);
  const parsed = finderSchema.safeParse(values);
  if (!parsed.success) return { message: "Check the highlighted fields.", errors: fieldErrors(parsed.error), values };
  const { shopId, supabase } = await officeContext();
  const googleUrl = googleMapsUrl(parsed.data.type, parsed.data.postcode);
  const found = await findNearbySuppliers(parsed.data);
  if (!found.ok) return { message: found.message, values, googleUrl };
  const { data: existing } = await supabase.from("suppliers").select("name, osm_id").eq("shop_id", shopId);
  const names = new Set((existing ?? []).map((s) => s.name.trim().toLowerCase()));
  const osmIds = new Set((existing ?? []).map((s) => s.osm_id).filter(Boolean));
  return {
    values,
    googleUrl,
    results: found.results.map((r) => ({ ...r, saved: osmIds.has(r.osmId) || names.has(r.name.toLowerCase()) })),
  };
}
