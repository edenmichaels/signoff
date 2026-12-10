import { csvFilename, csvResponse, toCsv } from "@/lib/csv-export";
import { requireShop } from "@/lib/data/session";
import { todayInBrisbane } from "@/lib/jobs/due";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

const PAGE = 1000;

/** Every customer in the shop as a CSV download (owner/office only, research gap G18). */
export async function GET() {
  const { active } = await requireShop();
  if (!can.manageCustomers(active.role)) return new Response("Only the owner or office can download customers.", { status: 403 });
  const supabase = await createClient();
  const rows: string[][] = [];
  // The database hands back at most 1000 rows at a time, so read in pages until the last short one.
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("customers")
      .select("name, contact_name, phone, email, billing_address, notes")
      .eq("shop_id", active.shop.id)
      .order("name")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) return new Response("Couldn't load your customers. Please try again.", { status: 500 });
    rows.push(...data.map((c) => [c.name, c.contact_name ?? "", c.phone ?? "", c.email ?? "", c.billing_address ?? "", c.notes ?? ""]));
    if (data.length < PAGE) break;
  }
  const csv = toCsv(["Name", "Contact", "Phone", "Email", "Billing address", "Notes"], rows);
  return csvResponse(csv, csvFilename("customers", todayInBrisbane()));
}
