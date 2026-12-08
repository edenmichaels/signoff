import { reminderEmail } from "@/lib/approval/emails";
import { isReminderDue } from "@/lib/approval/reminders";
import { createApprovalToken } from "@/lib/approval/token";
import { sendEmail } from "@/lib/email/send";
import { siteUrl } from "@/lib/site-url";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Runs once a day (see vercel.json). Emails one reminder to customers who were
 * emailed a proof and haven't answered after the shop's number of days.
 * The original token isn't stored, so the reminder carries a fresh link for the
 * same proof that expires at the same time.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Not allowed", { status: 401 });
  }
  const admin = createAdminClient();
  const { data: links, error } = await admin
    .from("approval_links")
    .select(
      "id, shop_id, proof_id, created_at, expires_at, revoked, emailed_to, reminder_sent_at, " +
        "proof:proofs!inner(revision, status, job:jobs(job_number, title, customer:customers(name, contact_name))), " +
        "shop:shops!inner(name, approval_reminder_days)",
    )
    .not("emailed_to", "is", null)
    .is("reminder_sent_at", null)
    .eq("revoked", false)
    .gt("expires_at", new Date().toISOString())
    .eq("proof.status", "sent")
    .limit(200);
  if (error) {
    console.error(error);
    return Response.json({ ok: false }, { status: 500 });
  }

  const base = await siteUrl();
  const now = new Date();
  let sent = 0;
  type Row = {
    id: string;
    shop_id: string;
    proof_id: string;
    created_at: string;
    expires_at: string;
    revoked: boolean;
    emailed_to: string | null;
    reminder_sent_at: string | null;
    proof: {
      revision: string;
      status: string;
      job: { job_number: string; title: string; customer: { name: string; contact_name: string | null } | null } | null;
    };
    shop: { name: string; approval_reminder_days: number };
  };
  for (const l of (links ?? []) as unknown as Row[]) {
    const due = isReminderDue(
      {
        createdAt: l.created_at,
        expiresAt: l.expires_at,
        revoked: l.revoked,
        emailedTo: l.emailed_to,
        reminderSentAt: l.reminder_sent_at,
        proofStatus: l.proof.status,
      },
      l.shop.approval_reminder_days,
      now,
    );
    if (!due || !l.emailed_to) continue;

    // Mark first, so a crash can't send the same reminder twice.
    const { data: claimed } = await admin
      .from("approval_links")
      .update({ reminder_sent_at: now.toISOString() })
      .eq("id", l.id)
      .is("reminder_sent_at", null)
      .select("id");
    if (!claimed?.length) continue;

    const { token, hash } = createApprovalToken();
    const { error: linkError } = await admin.from("approval_links").insert({
      shop_id: l.shop_id,
      proof_id: l.proof_id,
      token_hash: hash,
      expires_at: l.expires_at,
      emailed_to: l.emailed_to,
      reminder_sent_at: now.toISOString(),
    });
    if (linkError) {
      console.error(linkError);
      continue;
    }
    const result = await sendEmail(
      l.emailed_to,
      reminderEmail({
        shopName: l.shop.name,
        jobNumber: l.proof.job?.job_number ?? "",
        jobTitle: l.proof.job?.title ?? "",
        revision: l.proof.revision,
        url: `${base}/a/${token}`,
        expiresAt: new Date(l.expires_at),
        customerName: l.proof.job?.customer?.contact_name || l.proof.job?.customer?.name || null,
      }),
    );
    if (result.sent) sent += 1;
  }
  return Response.json({ ok: true, sent });
}
