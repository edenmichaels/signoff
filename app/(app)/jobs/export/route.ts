import { formatMoney } from "@/lib/calc/money";
import { csvFilename, csvResponse, toCsv } from "@/lib/csv-export";
import { requireShop } from "@/lib/data/session";
import { todayInBrisbane } from "@/lib/jobs/due";
import { JOB_STATUS_LABELS } from "@/lib/jobs/status";
import { loadQuoteTotals } from "@/lib/quotes/load";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

const PAGE = 1000;

/** Every job in the shop with its quote total, as a CSV download (owner/office only, research gap G18). */
export async function GET() {
  const { active } = await requireShop();
  if (!can.manageQuotes(active.role)) return new Response("Only the owner or office can download jobs.", { status: 403 });
  const supabase = await createClient();
  const quoteTotals = await loadQuoteTotals(supabase, active.shop);
  const rows: string[][] = [];
  // The database hands back at most 1000 rows at a time, so read in pages until the last short one.
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("jobs")
      .select("id, job_number, title, status, due_date, customer:customers(name)")
      .eq("shop_id", active.shop.id)
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) return new Response("Couldn't load your jobs. Please try again.", { status: 500 });
    for (const j of data) {
      const quote = quoteTotals.get(j.id);
      const total = quote ? `${formatMoney(quote.totalMinor, active.shop.currency)}${quote.complete ? "" : " (not all priced)"}` : "";
      rows.push([j.job_number, j.title, j.customer?.name ?? "", JOB_STATUS_LABELS[j.status], j.due_date ?? "", total]);
    }
    if (data.length < PAGE) break;
  }
  const csv = toCsv(["Job number", "Title", "Customer", "Status", "Due date", "Quote total (incl. tax)"], rows);
  return csvResponse(csv, csvFilename("jobs", todayInBrisbane()));
}
