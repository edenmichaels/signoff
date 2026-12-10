import { emailConfigured, sendEmail } from "@/lib/email/send";
import { isQuietWeek, weeklyBuckets, weeklySummaryEmail } from "@/lib/email/weekly-summary";
import { isWaitingForDeposit } from "@/lib/jobs/deposit-status";
import { todayInBrisbane } from "@/lib/jobs/due";
import { loadQuoteTotals } from "@/lib/quotes/load";
import { siteUrl } from "@/lib/site-url";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Runs Monday 7 am Brisbane (Sunday 21:00 UTC, see vercel.json). Emails each owner of every real (not demo) shop
 * a "what's on" summary: overdue, due this week, waiting on customers and unpaid deposits. Shops with nothing to
 * report get no email.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Not allowed", { status: 401 });
  }
  if (!emailConfigured()) {
    console.error("Weekly summary skipped: RESEND_API_KEY is not set.");
    return Response.json({ ok: true, sent: 0, skipped: "Email isn't set up yet." });
  }

  const admin = createAdminClient();
  const { data: shops, error } = await admin.from("shops").select("*").eq("is_demo", false).limit(1000);
  if (error) {
    console.error(error);
    return Response.json({ ok: false }, { status: 500 });
  }

  const base = await siteUrl();
  const today = todayInBrisbane();
  let sent = 0;
  for (const shop of shops ?? []) {
    const { data: owners } = await admin.from("shop_members").select("email").eq("shop_id", shop.id).eq("role", "owner");
    const to = [...new Set((owners ?? []).map((o) => o.email?.trim().toLowerCase()).filter((e): e is string => Boolean(e)))];
    if (!to.length) continue;

    const [{ data: jobs, error: jobsError }, { data: proofs }, quoteTotals] = await Promise.all([
      admin
        .from("jobs")
        .select("id, job_number, title, status, due_date, deposit_paid_at, customer:customers(name)")
        .eq("shop_id", shop.id)
        .not("status", "in", "(installed,invoiced,cancelled)")
        .limit(1000),
      admin.from("proofs").select("job_id").eq("shop_id", shop.id).eq("status", "sent"),
      shop.deposit_percent > 0 ? loadQuoteTotals(admin, shop) : Promise.resolve(new Map<string, { totalMinor: number }>()),
    ]);
    if (jobsError) {
      console.error(jobsError);
      continue;
    }
    const proofSent = new Set((proofs ?? []).map((p) => p.job_id));
    const buckets = weeklyBuckets(
      (jobs ?? []).map((j) => ({
        id: j.id,
        jobNumber: j.job_number,
        title: j.title,
        customerName: j.customer?.name ?? "",
        status: j.status,
        dueDate: j.due_date,
        proofSent: proofSent.has(j.id),
        waitingForDeposit: isWaitingForDeposit({
          status: j.status,
          quoteTotalMinor: quoteTotals.get(j.id)?.totalMinor ?? null,
          depositPercent: shop.deposit_percent,
          depositPaidAt: j.deposit_paid_at,
        }),
      })),
      today,
    );
    if (isQuietWeek(buckets)) continue;

    // One email per owner, so no owner sees another's address.
    const email = weeklySummaryEmail({ shopName: shop.name, baseUrl: base, today, buckets });
    for (const address of to) {
      const result = await sendEmail(address, email);
      if (result.sent) sent += 1;
    }
  }
  return Response.json({ ok: true, sent });
}
