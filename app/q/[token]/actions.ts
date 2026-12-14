"use server";

import { headers } from "next/headers";
import { quoteAnsweredEmail } from "@/lib/approval/emails";
import { clientIp } from "@/lib/approval/client-ip";
import { hashToken, looksLikeToken } from "@/lib/approval/token";
import { sendEmail } from "@/lib/email/send";
import { quoteAnswerSchema, quoteSnapshotSchema, type QuoteAnswerInput } from "@/lib/quotes/snapshot";
import { siteUrl } from "@/lib/site-url";
import { createAdminClient } from "@/lib/supabase/admin";

export type QuoteAnswerResult = { ok: true } | { ok: false; message: string; field?: "name" | "agree" | "comment" };

/** Lets the shop's owner and office know. Never stops the customer's answer from being saved. */
async function tellTheShop(tokenHash: string) {
  try {
    const admin = createAdminClient();
    const { data: link } = await admin.rpc("quote_link_for", { p_token_hash: tokenHash });
    if (!link?.quote_id) return;
    const { data: quote } = await admin
      .from("quotes")
      .select("status, answered_name, answered_comment, sent_snapshot, job:jobs(id, job_number, title)")
      .eq("id", link.quote_id)
      .single();
    if (!quote?.job || !quote.answered_name) return;
    const { data: staff } = await admin.from("shop_members").select("email").eq("shop_id", link.shop_id).in("role", ["owner", "office"]);
    const to = (staff ?? []).map((s) => s.email).filter((e): e is string => Boolean(e));
    const snapshot = quoteSnapshotSchema.safeParse(quote.sent_snapshot);
    await sendEmail(
      to,
      quoteAnsweredEmail({
        jobNumber: quote.job.job_number,
        jobTitle: quote.job.title,
        total: snapshot.success ? snapshot.data.totals.total : "",
        accepted: quote.status === "accepted",
        by: quote.answered_name,
        comment: quote.answered_comment,
        jobUrl: `${await siteUrl()}/jobs/${quote.job.id}`,
      }),
    );
  } catch (e) {
    console.error("Couldn't email the shop", e);
  }
}

function dbMessage(message: string | undefined) {
  return message && !/permission|violates|syntax/i.test(message) ? message : "Something went wrong. Please try again.";
}

/** The customer accepts (name + tick) or declines (name + reason) the quote from their link. */
export async function answerQuote(token: string, input: QuoteAnswerInput): Promise<QuoteAnswerResult> {
  if (!looksLikeToken(token)) return { ok: false, message: "This link isn't valid." };
  const parsed = quoteAnswerSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path[0] === "comment" ? "comment" : "name";
    return { ok: false, message: issue?.message ?? "Check your answer.", field };
  }
  if (parsed.data.accept && !parsed.data.agree) return { ok: false, message: "Tick the box to accept the quote.", field: "agree" };

  const h = await headers();
  const hash = hashToken(token);
  const admin = createAdminClient();
  const { error } = await admin.rpc("answer_quote", {
    p_token_hash: hash,
    p_accept: parsed.data.accept,
    p_name: parsed.data.name,
    p_comment: parsed.data.comment as string,
    // No IP (e.g. local testing) is stored as empty rather than made up.
    p_ip: clientIp(h) as string,
    p_user_agent: h.get("user-agent") ?? "",
  });
  if (error) return { ok: false, message: dbMessage(error.message) };
  await tellTheShop(hash);
  return { ok: true };
}
