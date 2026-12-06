"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { customerSchema, siteSchema } from "@/lib/customers/schema";
import { friendlyDbError, parseForm } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { createClient } from "@/lib/supabase/server";

export async function createCustomer(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(customerSchema, form);
  if (parsed.error) return parsed.error;
  const { active } = await requireShop();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .insert({ ...parsed.data, shop_id: active.shop.id })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: friendlyDbError(error?.message) };
  redirect(`/customers/${data.id}`);
}

export async function updateCustomer(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(customerSchema, form);
  if (parsed.error) return parsed.error;
  const supabase = await createClient();
  const { error } = await supabase.from("customers").update(parsed.data).eq("id", id);
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath(`/customers/${id}`);
  return { ok: true, message: "Saved." };
}

export async function addSite(customerId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(siteSchema, form);
  if (parsed.error) return parsed.error;
  const { active } = await requireShop();
  const supabase = await createClient();
  const { error } = await supabase
    .from("sites")
    .insert({ ...parsed.data, customer_id: customerId, shop_id: active.shop.id });
  if (error) return { ok: false, message: friendlyDbError(error.message), values: parsed.data as never };
  revalidatePath(`/customers/${customerId}`);
  return { ok: true, message: "Site added." };
}
