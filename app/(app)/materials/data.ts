import "server-only";
import { redirect } from "next/navigation";
import { requireShop } from "@/lib/data/session";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

/** Categories and suppliers for the product form. Owner/office only. */
export async function productFormData() {
  const { active } = await requireShop();
  if (!can.manageMaterials(active.role)) redirect("/materials");
  const supabase = await createClient();
  const [{ data: categories }, { data: suppliers }] = await Promise.all([
    supabase.from("material_categories").select("id, name, group, sold_by").eq("shop_id", active.shop.id).order("sort"),
    supabase.from("suppliers").select("id, name").eq("shop_id", active.shop.id).order("favourite", { ascending: false }).order("name"),
  ]);
  return { active, supabase, categories: categories ?? [], suppliers: suppliers ?? [] };
}
