"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { customerProofEmail } from "@/lib/approval/emails";
import { createApprovalToken } from "@/lib/approval/token";
import { friendlyDbError } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { sendEmail } from "@/lib/email/send";
import { can } from "@/lib/shops/roles";
import { siteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";

export type SendResult =
  | { ok: true; url: string; emailed: boolean; emailNote: string | null }
  | { ok: false; message: string };

const sendSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(320)
    .optional()
    .transform((v) => v || null)
    .pipe(z.email({ error: "That email address doesn't look right." }).nullable()),
  emailIt: z.boolean(),
});

/**
 * Sends a proof to the customer: makes a new private link, and emails it if asked.
 * The token is shown once and never stored, only its hash.
 */
export async function sendProofToCustomer(
  jobId: string,
  proofId: string,
  input: { email?: string; emailIt: boolean },
): Promise<SendResult> {
  const user = await requireShop();
  if (!can.editProofs(user.active.role)) return { ok: false, message: "Your role can't send proofs." };
  const parsed = sendSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the email address." };
  const { email, emailIt } = parsed.data;
  if (emailIt && !email) return { ok: false, message: "Add the customer's email address, or untick the email box." };

  const supabase = await createClient();
  const { token, hash } = createApprovalToken();
  const { data: linkId, error } = await supabase.rpc("send_proof", {
    p_proof: proofId,
    p_token_hash: hash,
    p_email: emailIt && email ? email : undefined,
  });
  if (error || !linkId) return { ok: false, message: friendlyDbError(error?.message) };

  const url = `${await siteUrl()}/a/${token}`;
  let emailed = false;
  let emailNote: string | null = null;
  if (emailIt && email) {
    const [{ data: proof }, { data: link }] = await Promise.all([
      supabase
        .from("proofs")
        .select("revision, job:jobs(job_number, title, customer:customers(name, contact_name))")
        .eq("id", proofId)
        .single(),
      supabase.from("approval_links").select("expires_at").eq("id", linkId).single(),
    ]);
    const message = customerProofEmail({
      shopName: user.active.shop.name,
      jobNumber: proof?.job?.job_number ?? "",
      jobTitle: proof?.job?.title ?? "",
      revision: proof?.revision ?? "",
      url,
      expiresAt: new Date(link?.expires_at ?? Date.now()),
      customerName: proof?.job?.customer?.contact_name || proof?.job?.customer?.name || null,
    });
    const result = await sendEmail(email, message, user.email);
    emailed = result.sent;
    if (!result.sent) emailNote = `${result.reason} Copy the link and send it yourself.`;
  }
  revalidatePath(`/jobs/${jobId}`);
  revalidatePath(`/jobs/${jobId}/proofs/${proofId}`);
  return { ok: true, url, emailed, emailNote };
}

export async function turnOffLink(jobId: string, proofId: string, linkId: string): Promise<{ ok: boolean; message?: string }> {
  await requireShop();
  const supabase = await createClient();
  const { error } = await supabase.rpc("revoke_approval_link", { p_link: linkId });
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath(`/jobs/${jobId}/proofs/${proofId}`);
  return { ok: true };
}
