"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { depositMinor } from "@/lib/calc/deposit";
import { friendlyDbError } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { loadQuoteTotals } from "@/lib/quotes/load";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

export type DepositResult = { ok: true } | { ok: false; message: string };

const jobIdSchema = z.uuid();
const BAD_LINK = "This job link isn't right. Go back to Jobs and open the job again.";

async function officeContext(jobId: unknown) {
  const parsed = jobIdSchema.safeParse(jobId);
  if (!parsed.success) return { ok: false, message: BAD_LINK } as const;
  const { active } = await requireShop();
  if (!can.manageQuotes(active.role)) return { ok: false, message: "Only the owner or office can record a deposit." } as const;
  return { ok: true, jobId: parsed.data, shop: active.shop, supabase: await createClient() } as const;
}

/** Records the deposit as paid now. The amount is worked out here from the quote total, not sent by the browser. */
export async function markDepositPaid(jobId: string): Promise<DepositResult> {
  const ctx = await officeContext(jobId);
  if (!ctx.ok) return ctx;
  if (ctx.shop.deposit_percent <= 0) return { ok: false, message: "Your shop doesn't ask for a deposit. Set a deposit % in Settings first." };
  const quote = (await loadQuoteTotals(ctx.supabase, ctx.shop, ctx.jobId)).get(ctx.jobId);
  if (!quote || quote.totalMinor <= 0) return { ok: false, message: "This job has no quote total yet, so there's no deposit to record." };

  const { data, error } = await ctx.supabase
    .from("jobs")
    .update({ deposit_paid_at: new Date().toISOString(), deposit_paid_amount: depositMinor(quote.totalMinor, ctx.shop.deposit_percent) })
    .eq("id", ctx.jobId)
    .select("id");
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  if (!data.length) return { ok: false, message: "That job wasn't found. Reload the page and try again." };
  revalidatePath(`/jobs/${ctx.jobId}`);
  revalidatePath("/jobs");
  return { ok: true };
}

/** Takes back a deposit recorded by mistake. */
export async function undoDepositPaid(jobId: string): Promise<DepositResult> {
  const ctx = await officeContext(jobId);
  if (!ctx.ok) return ctx;
  const { data, error } = await ctx.supabase
    .from("jobs")
    .update({ deposit_paid_at: null, deposit_paid_amount: null })
    .eq("id", ctx.jobId)
    .select("id");
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  if (!data.length) return { ok: false, message: "That job wasn't found. Reload the page and try again." };
  revalidatePath(`/jobs/${ctx.jobId}`);
  revalidatePath("/jobs");
  return { ok: true };
}
