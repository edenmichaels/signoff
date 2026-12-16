import "server-only";

import { createClient } from "@/lib/supabase/server";

/** Cheap "is there at least one?" counts for the owner's Get started list. Null if any of them fails. */
export async function loadSetupCounts(shopId: string) {
  const supabase = await createClient();
  const count = (table: "customers" | "suppliers" | "products" | "approval_links") =>
    supabase.from(table).select("id", { count: "exact", head: true }).eq("shop_id", shopId).limit(1);
  try {
    // Sending a proof is the only thing that makes an approval link.
    const [customers, suppliers, materials, links] = await Promise.all([count("customers"), count("suppliers"), count("products"), count("approval_links")]);
    if (customers.error || suppliers.error || materials.error || links.error) return null;
    return {
      customerCount: customers.count ?? 0,
      supplierCount: suppliers.count ?? 0,
      materialCount: materials.count ?? 0,
      proofsSentCount: links.count ?? 0,
    };
  } catch {
    return null;
  }
}
