"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { friendlyDbError } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { fieldErrors, formToObject } from "@/lib/forms";
import { quoteLineSchema } from "@/lib/quotes/schema";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

export type QuoteResult = { ok: true } | { ok: false; message: string };

const uuid = z.uuid();
const NOT_FOUND = "That quote line wasn't found. Reload the page and try again.";

async function officeContext(jobId: string) {
  if (!uuid.safeParse(jobId).success) throw new Error("This job link isn't right. Go back to Jobs and open the job again.");
  const user = await requireShop();
  if (!can.manageQuotes(user.active.role)) throw new Error("Only the owner or office can change quotes.");
  const supabase = await createClient();
  const { data: quote } = await supabase.from("quotes").select("id").eq("job_id", jobId).maybeSingle();
  return { user, supabase, quoteId: quote?.id ?? null };
}

/** Adds a line (making the job's quote first if needed, with the shop's current rates) or saves changes to one. */
export async function saveQuoteLine(jobId: string, lineId: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  const { user, supabase, quoteId } = await officeContext(jobId);
  const shop = user.active.shop;
  const values = formToObject(form);
  if (values.product_id && !values.material_name?.trim()) {
    // Picked from the product list: use the product's name.
    const { data: product } = await supabase.from("products").select("name").eq("id", values.product_id).maybeSingle();
    if (product) values.material_name = product.name;
  }
  const parsed = quoteLineSchema(shop.units).safeParse(values);
  if (!parsed.success) return { ok: false, message: "Check the line details.", errors: fieldErrors(parsed.error), values };

  if (lineId) {
    if (!quoteId) return { ok: false, message: NOT_FOUND, values };
    const { data, error } = await supabase.from("quote_lines").update(parsed.data).eq("id", lineId).eq("quote_id", quoteId).select("id");
    if (error) return { ok: false, message: friendlyDbError(error.message), values };
    if (!data.length) return { ok: false, message: NOT_FOUND, values };
  } else {
    let id = quoteId;
    if (!id) {
      const { data, error } = await supabase
        .from("quotes")
        .insert({ shop_id: shop.id, job_id: jobId, labour_rate_minor: shop.labour_rate_minor, markup_pct: shop.markup_pct, tax_rate: shop.tax_rate })
        .select("id")
        .single();
      if (error) return { ok: false, message: friendlyDbError(error.message), values };
      id = data.id;
    }
    const { data: last } = await supabase.from("quote_lines").select("position").eq("quote_id", id).order("position", { ascending: false }).limit(1).maybeSingle();
    const { error } = await supabase.from("quote_lines").insert({ ...parsed.data, shop_id: shop.id, quote_id: id, position: (last?.position ?? -1) + 1 });
    if (error) return { ok: false, message: friendlyDbError(error.message), values };
  }
  revalidatePath(`/jobs/${jobId}`);
  return { ok: true, message: lineId ? "Line saved." : "Line added." };
}

/** Replaces the quote's labour rate, markup and tax rate with the ones in Settings now. */
export async function applyCurrentRates(jobId: string): Promise<QuoteResult> {
  const { user, supabase, quoteId } = await officeContext(jobId);
  if (!quoteId) return { ok: false, message: "This job has no quote yet. Add a line first." };
  const shop = user.active.shop;
  const { error } = await supabase
    .from("quotes")
    .update({ labour_rate_minor: shop.labour_rate_minor, markup_pct: shop.markup_pct, tax_rate: shop.tax_rate })
    .eq("id", quoteId);
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath(`/jobs/${jobId}`);
  return { ok: true };
}

export async function deleteQuoteLine(jobId: string, lineId: string): Promise<QuoteResult> {
  const { supabase, quoteId } = await officeContext(jobId);
  if (!quoteId) return { ok: false, message: NOT_FOUND };
  const { data, error } = await supabase.from("quote_lines").delete().eq("id", lineId).eq("quote_id", quoteId).select("id");
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  if (!data.length) return { ok: false, message: NOT_FOUND };
  revalidatePath(`/jobs/${jobId}`);
  return { ok: true };
}
