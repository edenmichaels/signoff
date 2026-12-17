"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { customerQuoteEmail } from "@/lib/approval/emails";
import { sendLinkSchema } from "@/lib/approval/schema";
import { createApprovalToken } from "@/lib/approval/token";
import { friendlyDbError } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { sendEmail } from "@/lib/email/send";
import { fieldErrors, formToObject } from "@/lib/forms";
import { linesFromProof } from "@/lib/quotes/from-proof";
import { quoteLineSchema } from "@/lib/quotes/schema";
import { quoteAnswerSchema, quoteDate, quoteSnapshot } from "@/lib/quotes/snapshot";
import { PRICED_PRODUCT_COLUMNS, priceQuote, toPricedProduct } from "@/lib/quotes/totals";
import { can } from "@/lib/shops/roles";
import { siteUrl } from "@/lib/site-url";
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

type Ctx = Awaited<ReturnType<typeof officeContext>>;

/** Makes the job's quote with the shop's current rates. */
async function startQuote(supabase: Ctx["supabase"], shop: Ctx["user"]["active"]["shop"], jobId: string): Promise<{ id: string } | { error: string }> {
  const { data, error } = await supabase
    .from("quotes")
    .insert({ shop_id: shop.id, job_id: jobId, labour_rate_minor: shop.labour_rate_minor, markup_pct: shop.markup_pct, tax_rate: shop.tax_rate })
    .select("id")
    .single();
  return error ? { error: friendlyDbError(error.message) } : { id: data.id };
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
    const made = quoteId ? { id: quoteId } : await startQuote(supabase, shop, jobId);
    if ("error" in made) return { ok: false, message: made.error, values };
    const id = made.id;
    const { data: last } = await supabase.from("quote_lines").select("position").eq("quote_id", id).order("position", { ascending: false }).limit(1).maybeSingle();
    const { error } = await supabase.from("quote_lines").insert({ ...parsed.data, shop_id: shop.id, quote_id: id, position: (last?.position ?? -1) + 1 });
    if (error) return { ok: false, message: friendlyDbError(error.message), values };
  }
  revalidatePath(`/jobs/${jobId}`);
  return { ok: true, message: lineId ? "Line saved." : "Line added." };
}

export type FromProofResult = { ok: boolean; message: string; notes?: string[] };

/** Starts an empty quote with one line per sign on the approved proof (or the latest one if none is approved). */
export async function fillQuoteFromProof(jobId: string): Promise<FromProofResult> {
  const { user, supabase, quoteId } = await officeContext(jobId);
  if (quoteId) {
    const { count, error } = await supabase.from("quote_lines").select("id", { count: "exact", head: true }).eq("quote_id", quoteId);
    if (error) return { ok: false, message: friendlyDbError(error.message) };
    if (count) return { ok: false, message: "This quote already has lines. Remove them first, or add more by hand." };
  }
  const { data: proofs, error: proofsError } = await supabase
    .from("proofs")
    .select("revision, status, created_at, sign_items(name, width_mm, height_mm, qty, sort, sign_item_materials(product_id, material_name, coverage, coverage_pct))")
    .eq("job_id", jobId)
    .neq("status", "superseded")
    .order("created_at", { ascending: false });
  if (proofsError) return { ok: false, message: friendlyDbError(proofsError.message) };
  const proof = proofs.find((p) => p.status === "approved") ?? proofs[0];
  if (!proof) return { ok: false, message: "This job has no proof yet. Add the signs on a proof first, or add lines by hand." };
  if (!proof.sign_items.length) return { ok: false, message: `Rev ${proof.revision} has no signs yet. Add them on the proof first.` };

  const { lines, notes } = linesFromProof(
    [...proof.sign_items]
      .sort((a, b) => a.sort - b.sort)
      .map((i) => ({
        name: i.name,
        widthMm: Number(i.width_mm),
        heightMm: Number(i.height_mm),
        qty: i.qty,
        materials: i.sign_item_materials.map((m) => ({
          productId: m.product_id,
          name: m.material_name,
          coverage: m.coverage,
          coveragePct: m.coverage_pct === null ? null : Number(m.coverage_pct),
        })),
      })),
  );
  const shop = user.active.shop;
  const made = quoteId ? { id: quoteId } : await startQuote(supabase, shop, jobId);
  if ("error" in made) return { ok: false, message: made.error };
  const { error } = await supabase
    .from("quote_lines")
    .insert(lines.map((l, position) => ({ ...l, shop_id: shop.id, quote_id: made.id, position })));
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath(`/jobs/${jobId}`);
  const source = proof.status === "approved" ? `approved Rev ${proof.revision}` : `Rev ${proof.revision} (not approved yet)`;
  return { ok: true, message: `Added ${lines.length} line${lines.length === 1 ? "" : "s"} from ${source}. Add the labour hours to each line.`, notes };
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

export type SendQuoteResult = { ok: true; url: string; emailed: boolean; emailNote: string | null } | { ok: false; message: string };

/**
 * Sends the quote: freezes it as it is now (lines, totals, deposit), makes a private link for the customer and
 * emails it if asked. The link is shown once and never stored, only its hash.
 */
export async function sendQuoteToCustomer(jobId: string, input: { email?: string; emailIt: boolean }): Promise<SendQuoteResult> {
  const { user, supabase, quoteId } = await officeContext(jobId);
  if (!quoteId) return { ok: false, message: "Add at least one line before sending the quote." };
  const parsed = sendLinkSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the email address." };
  const { email, emailIt } = parsed.data;
  if (emailIt && !email) return { ok: false, message: "Add the customer's email address, or untick the email box." };

  const shop = user.active.shop;
  const [{ data: quote, error: quoteError }, { data: productRows, error: productsError }, { data: job, error: jobError }] = await Promise.all([
    supabase
      .from("quotes")
      .select("labour_rate_minor, markup_pct, tax_rate, quote_lines(sign_type, width_mm, height_mm, qty, product_id, material_name, vinyl_m2, vinyl_product_id, labour_hours, position)")
      .eq("id", quoteId)
      .single(),
    supabase.from("products").select(PRICED_PRODUCT_COLUMNS).eq("shop_id", shop.id),
    supabase.from("jobs").select("job_number, title, customer:customers(name, contact_name), site:sites(address)").eq("id", jobId).single(),
  ]);
  const loadError = quoteError ?? productsError ?? jobError;
  if (loadError || !quote || !productRows || !job) return { ok: false, message: friendlyDbError(loadError?.message) };
  const priced = priceQuote(quote, productRows.map(toPricedProduct), { kerfMm: Number(shop.kerf_mm) });
  if (!priced) return { ok: false, message: "Add at least one line before sending the quote." };

  const snapshot = quoteSnapshot({
    shop: { name: shop.name, address: shop.address, taxName: shop.tax_name, currency: shop.currency, units: shop.units, depositPercent: shop.deposit_percent },
    job: { number: job.job_number, title: job.title },
    customer: { name: job.customer?.name ?? "", contactName: job.customer?.contact_name ?? null, siteAddress: job.site?.address ?? null },
    lines: [...quote.quote_lines]
      .sort((a, b) => a.position - b.position)
      .map((l) => ({ ...l, width_mm: Number(l.width_mm), height_mm: Number(l.height_mm) })),
    totals: priced.totals,
    taxRate: Number(quote.tax_rate),
    date: quoteDate(),
  });

  const { token, hash } = createApprovalToken();
  const { data: linkId, error } = await supabase.rpc("send_quote", {
    p_quote: quoteId,
    p_snapshot: snapshot,
    p_token_hash: hash,
    p_email: emailIt && email ? email : undefined,
  });
  if (error || !linkId) return { ok: false, message: friendlyDbError(error?.message) };

  const url = `${await siteUrl()}/q/${token}`;
  let emailed = false;
  let emailNote: string | null = null;
  if (emailIt && email) {
    const { data: link } = await supabase.from("quote_links").select("expires_at").eq("id", linkId).single();
    const result = await sendEmail(
      email,
      customerQuoteEmail({
        shopName: shop.name,
        jobNumber: job.job_number,
        jobTitle: job.title,
        total: snapshot.totals.total,
        url,
        expiresAt: new Date(link?.expires_at ?? Date.now()),
        customerName: job.customer?.contact_name || job.customer?.name || null,
      }),
      user.email,
    );
    emailed = result.sent;
    if (!result.sent) emailNote = `${result.reason} Copy the link and send it yourself.`;
  }
  revalidatePath(`/jobs/${jobId}`);
  return { ok: true, url, emailed, emailNote };
}

/** Puts a sent (or answered) quote back to draft so it can be changed. Turns off the customer's link. */
export async function changeSentQuote(jobId: string): Promise<QuoteResult> {
  const { supabase, quoteId } = await officeContext(jobId);
  if (!quoteId) return { ok: false, message: "This job has no quote yet." };
  const { error } = await supabase.rpc("reopen_quote", { p_quote: quoteId });
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath(`/jobs/${jobId}`);
  return { ok: true };
}

/** The customer said yes or no by phone or in person; the office records it. */
export async function recordQuoteAnswer(jobId: string, input: { accept: boolean; name: string; comment?: string }): Promise<QuoteResult> {
  const { supabase, quoteId } = await officeContext(jobId);
  if (!quoteId) return { ok: false, message: "This job has no quote yet." };
  const parsed = quoteAnswerSchema.safeParse(input);
  if (!parsed.success) {
    // The checks are worded for the customer; say it the shop's way here.
    const field = parsed.error.issues[0]?.path[0];
    const message =
      field === "comment" && !input.accept
        ? "Add a note saying why they said no."
        : field === "name"
          ? "Type the name of the person who answered."
          : (parsed.error.issues[0]?.message ?? "Check the answer.");
    return { ok: false, message };
  }
  const { error } = await supabase.rpc("answer_quote_for_customer", {
    p_quote: quoteId,
    p_accept: parsed.data.accept,
    p_name: parsed.data.name,
    p_comment: parsed.data.comment ?? undefined,
  });
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath(`/jobs/${jobId}`);
  return { ok: true };
}
