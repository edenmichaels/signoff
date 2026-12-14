import Link from "next/link";
import { HelpTip } from "@/components/help";
import { formatMoney } from "@/lib/calc/money";
import { invoiceRow } from "@/lib/quotes/invoice";
import type { JobQuoteTotal } from "@/lib/quotes/load";
import { quoteSnapshotSchema } from "@/lib/quotes/snapshot";
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { MarkInvoicedButton } from "./mark-invoiced-button";

/** Installed jobs waiting for an invoice, with what to charge. */
export async function ReadyToInvoice({ shop, totals }: { shop: Tables<"shops">; totals: Map<string, JobQuoteTotal> }) {
  const supabase = await createClient();
  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("id, job_number, title, deposit_paid_amount, customer:customers(name), quote:quotes(status, sent_snapshot)")
    .eq("shop_id", shop.id)
    .eq("status", "installed")
    .order("updated_at")
    .limit(100);
  const money = (minor: number) => formatMoney(minor, shop.currency);

  return (
    <section aria-labelledby="invoice-h" className="card flex flex-col gap-3">
      <div className="flex items-center gap-1.5">
        <h2 id="invoice-h" className="card-title">
          Ready to invoice
        </h2>
        <HelpTip label="ready to invoice">
          Installed jobs that haven&rsquo;t been invoiced. The amount is the quote the customer accepted (or today&rsquo;s quote if they didn&rsquo;t accept
          one online), less any deposit paid. Make the invoice in your accounts software, then press Mark invoiced.
        </HelpTip>
      </div>
      {error ? (
        <p role="alert">This list couldn&rsquo;t load just now. Refresh the page to try again.</p>
      ) : jobs.length === 0 ? (
        <p className="text-muted">Nothing to invoice. Jobs show here once their install is finished.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {jobs.map((job) => {
            // One quote per job (unique in the database).
            const quote = job.quote[0];
            const sent = quote?.status === "accepted" ? quoteSnapshotSchema.safeParse(quote.sent_snapshot) : null;
            const row = invoiceRow({
              jobId: job.id,
              accepted: sent?.success ? { totalMinor: sent.data.totalMinor } : null,
              today: totals.get(job.id) ?? null,
              depositPaidMinor: job.deposit_paid_amount,
            });
            return (
              <li key={job.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex flex-col">
                  <Link href={`/jobs/${job.id}`} className="font-semibold underline">
                    {job.job_number} {job.title}
                  </Link>
                  <span className="text-sm text-muted">{job.customer?.name}</span>
                </div>
                <div className="ml-auto flex flex-col text-right">
                  {row.balanceMinor === null ? (
                    <span className="text-muted">No quote</span>
                  ) : (
                    <>
                      <span className="font-heading text-lg font-bold">{money(row.balanceMinor)}</span>
                      <span className="text-sm text-muted">
                        {row.depositPaidMinor ? `${money(row.totalMinor!)} less ${money(row.depositPaidMinor)} deposit` : "Quote total"}
                        {row.basis === "accepted" ? ", as accepted" : ", at today's prices"}
                      </span>
                      {row.unpriced ? <span className="text-sm text-danger">Not all priced: check the quote</span> : null}
                    </>
                  )}
                </div>
                <MarkInvoicedButton jobId={job.id} label={`${job.job_number}`} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
