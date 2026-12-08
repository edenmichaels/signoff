"use server";

import { headers } from "next/headers";
import { shopNoticeEmail } from "@/lib/approval/emails";
import { clientIp } from "@/lib/approval/client-ip";
import { approveSchema, changesSchema, type ChangesInput } from "@/lib/approval/schema";
import { hashToken, looksLikeToken } from "@/lib/approval/token";
import { sendEmail } from "@/lib/email/send";
import { siteUrl } from "@/lib/site-url";
import { createAdminClient } from "@/lib/supabase/admin";

export type AnswerResult = { ok: true } | { ok: false; message: string; field?: "name" | "agree" | "comments" };

async function visitor() {
  const h = await headers();
  // No IP (e.g. local testing) is stored as empty rather than made up.
  return { p_ip: clientIp(h) as string, p_user_agent: h.get("user-agent") ?? "" };
}

/** Lets the shop's office staff know. Never stops the customer's answer from being saved. */
async function tellTheShop(proofId: string, action: "approved" | "changes_requested", by: string | null, comments: string[]) {
  try {
    const admin = createAdminClient();
    const { data: proof } = await admin
      .from("proofs")
      .select("revision, shop_id, job:jobs(id, job_number, title)")
      .eq("id", proofId)
      .single();
    if (!proof?.job) return;
    const { data: staff } = await admin
      .from("shop_members")
      .select("email")
      .eq("shop_id", proof.shop_id)
      .in("role", ["owner", "office", "designer"]);
    const to = (staff ?? []).map((s) => s.email).filter((e): e is string => Boolean(e));
    await sendEmail(
      to,
      shopNoticeEmail({
        jobNumber: proof.job.job_number,
        jobTitle: proof.job.title,
        revision: proof.revision,
        action,
        by,
        comments,
        jobUrl: `${await siteUrl()}/jobs/${proof.job.id}`,
      }),
    );
  } catch (e) {
    console.error("Couldn't email the shop", e);
  }
}

function dbMessage(message: string | undefined) {
  return message && !/permission|violates|syntax/i.test(message) ? message : "Something went wrong. Please try again.";
}

export async function approveProof(token: string, input: { name: string; agree: boolean }): Promise<AnswerResult> {
  if (!looksLikeToken(token)) return { ok: false, message: "This link isn't valid." };
  const parsed = approveSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: issue?.message ?? "Check your answer.", field: issue?.path[0] === "agree" ? "agree" : "name" };
  }
  const admin = createAdminClient();
  const { data: proofId, error } = await admin.rpc("approve_proof", {
    p_token_hash: hashToken(token),
    p_name: parsed.data.name,
    ...(await visitor()),
  });
  if (error || !proofId) return { ok: false, message: dbMessage(error?.message) };
  await tellTheShop(proofId, "approved", parsed.data.name, []);
  return { ok: true };
}

export async function requestChanges(token: string, input: ChangesInput): Promise<AnswerResult> {
  if (!looksLikeToken(token)) return { ok: false, message: "This link isn't valid." };
  const parsed = changesSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Write what you'd like changed.", field: "comments" };
  }
  const admin = createAdminClient();
  const { data: proofId, error } = await admin.rpc("request_proof_changes", {
    p_token_hash: hashToken(token),
    p_name: (parsed.data.name || null) as string,
    p_comments: parsed.data.comments.map((c) => ({ text: c.text, pin: c.pin ?? null })),
    ...(await visitor()),
  });
  if (error || !proofId) return { ok: false, message: dbMessage(error?.message) };
  await tellTheShop(proofId, "changes_requested", parsed.data.name || null, parsed.data.comments.map((c) => c.text));
  return { ok: true };
}
