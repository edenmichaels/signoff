import "server-only";

import type { Tables } from "@/lib/supabase/database.types";
import type { createClient } from "@/lib/supabase/server";
import { PRICED_PRODUCT_COLUMNS, priceQuote, toPricedProduct } from "./totals";

export type JobQuoteTotal = { totalMinor: number; complete: boolean };

/**
 * Quote totals (incl. tax) by job, at today's buy prices. `complete` is false when something on the quote
 * couldn't be priced. Only owner/office get any back: the database hides quotes from everyone else.
 */
export async function loadQuoteTotals(
  supabase: Awaited<ReturnType<typeof createClient>>,
  shop: Tables<"shops">,
  jobId?: string,
): Promise<Map<string, JobQuoteTotal>> {
  let query = supabase
    .from("quotes")
    .select("job_id, labour_rate_minor, markup_pct, tax_rate, quote_lines(sign_type, width_mm, height_mm, qty, product_id, vinyl_m2, vinyl_product_id, labour_hours)")
    .eq("shop_id", shop.id);
  if (jobId) query = query.eq("job_id", jobId);
  const out = new Map<string, JobQuoteTotal>();
  // If either lookup fails, show no totals rather than a wrong one; the Quote section on the job still works.
  const { data: quotes, error } = await query;
  if (error || !quotes.length) return out;

  const { data: rows, error: productsError } = await supabase.from("products").select(PRICED_PRODUCT_COLUMNS).eq("shop_id", shop.id);
  if (productsError) return out;
  const products = rows.map(toPricedProduct);
  for (const q of quotes) {
    const priced = priceQuote(q, products, { kerfMm: Number(shop.kerf_mm) });
    if (priced) out.set(q.job_id, { totalMinor: priced.totals.totalMinor, complete: priced.notes.length === 0 });
  }
  return out;
}
