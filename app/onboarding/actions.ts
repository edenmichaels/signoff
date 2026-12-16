"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { friendlyDbError, parseForm } from "@/lib/data/action-helpers";
import { setActiveShop } from "@/lib/data/active-shop";
import { newShopSchema } from "@/lib/shops/schema";
import { createClient } from "@/lib/supabase/server";

export async function createShop(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(newShopSchema, form);
  if (parsed.error) return parsed.error;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_shop", {
    p_name: parsed.data.name,
    p_currency: parsed.data.currency,
    p_tax_name: parsed.data.tax_name,
    p_tax_rate: parsed.data.tax_rate,
    p_units: parsed.data.units,
  });
  if (error || !data) return { ok: false, message: friendlyDbError(error?.message) };
  await setActiveShop(data);
  redirect("/jobs");
}
