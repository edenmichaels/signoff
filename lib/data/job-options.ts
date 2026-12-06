import "server-only";
import { ROLE_LABELS } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

/** Customers, sites and people to pick from on a job form. */
export async function getJobFormOptions(shopId: string) {
  const supabase = await createClient();
  const [{ data: customers }, { data: sites }, { data: members }] = await Promise.all([
    supabase.from("customers").select("id, name").eq("shop_id", shopId).order("name"),
    supabase.from("sites").select("id, address, customer_id").eq("shop_id", shopId).order("address"),
    supabase.from("shop_members").select("user_id, email, role").eq("shop_id", shopId).order("email"),
  ]);
  return {
    customers: (customers ?? []).map((c) => ({ id: c.id, label: c.name })),
    sites: (sites ?? []).map((s) => ({ id: s.id, label: s.address, customerId: s.customer_id })),
    people: (members ?? []).map((m) => ({
      id: m.user_id,
      label: `${m.email ?? "Team member"} (${ROLE_LABELS[m.role]})`,
    })),
  };
}
