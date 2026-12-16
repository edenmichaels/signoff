"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { friendlyDbError, parseForm } from "@/lib/data/action-helpers";
import { formToObject } from "@/lib/forms";
import { requireShop } from "@/lib/data/session";
import { ROLES, can, type Role } from "@/lib/shops/roles";
import { inviteSchema, shopColoursSchema, shopSettingsSchema } from "@/lib/shops/schema";
import { createClient } from "@/lib/supabase/server";

async function ownerShopId() {
  const { active } = await requireShop();
  if (!can.manageShop(active.role)) throw new Error("Only the shop owner can do that.");
  return active.shop.id;
}

export async function saveShopSettings(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(shopSettingsSchema, form);
  if (parsed.error) return parsed.error;
  const shopId = await ownerShopId();
  const supabase = await createClient();
  const { proof_disclaimer, labour_rate, ...rest } = parsed.data;
  const { error } = await supabase
    .from("shops")
    .update({ ...rest, labour_rate_minor: labour_rate, proof_disclaimer: proof_disclaimer ?? "Colours on screen are approximate." })
    .eq("id", shopId);
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved." };
}

export async function saveShopColours(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(shopColoursSchema, form);
  if (parsed.error) return parsed.error;
  const shopId = await ownerShopId();
  const supabase = await createClient();
  const { error } = await supabase.from("shops").update(parsed.data).eq("id", shopId);
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: parsed.data.brand_color || parsed.data.highlight_color ? "Colours saved. Everyone in your shop sees them now." : "Back to SignOff's orange and yellow.",
  };
}

export async function inviteMember(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(inviteSchema, form);
  if (parsed.error) return parsed.error;
  const shopId = await ownerShopId();
  const supabase = await createClient();
  const { error } = await supabase
    .from("shop_invites")
    .upsert({ shop_id: shopId, email: parsed.data.email, role: parsed.data.role, accepted_at: null }, {
      onConflict: "shop_id,email",
    });
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath("/settings");
  return {
    ok: true,
    message: `Invite saved. Ask ${parsed.data.email} to sign in at this app's address with that email.`,
  };
}

export async function changeRole(memberId: string, form: FormData): Promise<void> {
  const role = String(form.get("role")) as Role;
  if (!ROLES.includes(role)) return;
  await ownerShopId();
  const supabase = await createClient();
  await supabase.from("shop_members").update({ role }).eq("id", memberId);
  revalidatePath("/settings");
}

export async function removeMember(memberId: string): Promise<void> {
  await ownerShopId();
  const supabase = await createClient();
  await supabase.from("shop_members").delete().eq("id", memberId);
  revalidatePath("/settings");
}

export async function cancelInvite(inviteId: string): Promise<void> {
  await ownerShopId();
  const supabase = await createClient();
  await supabase.from("shop_invites").delete().eq("id", inviteId);
  revalidatePath("/settings");
}

export async function saveLogo(path: string | null): Promise<{ ok: boolean; message: string }> {
  const shopId = await ownerShopId();
  if (path !== null && !/^[0-9a-f-]{36}\/logo-\d+\.(png|jpg)$/.test(path)) return { ok: false, message: "That logo couldn't be saved." };
  if (path !== null && !path.startsWith(`${shopId}/`)) return { ok: false, message: "Wrong folder." };
  const supabase = await createClient();
  const { error } = await supabase.from("shops").update({ logo_path: path }).eq("id", shopId);
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath("/", "layout");
  return { ok: true, message: path ? "Logo saved." : "Logo removed." };
}

const wastePct = z.coerce
  .number({ error: "Enter a number." })
  .min(0, { error: "Can't be below 0%." })
  .max(100, { error: "Can't be over 100%." });

export async function saveCategoryWaste(_prev: FormState, form: FormData): Promise<FormState> {
  const shopId = await ownerShopId();
  const values = formToObject(form);
  const errors: Record<string, string> = {};
  const updates: { id: string; pct: number }[] = [];
  for (const [key, raw] of Object.entries(values)) {
    const id = key.startsWith("waste_") ? key.slice(6) : null;
    if (!id || !z.uuid().safeParse(id).success) continue;
    const r = wastePct.safeParse(raw === "" ? undefined : raw);
    if (!r.success) errors[key] = r.error.issues[0]?.message ?? "Check this.";
    else updates.push({ id, pct: r.data });
  }
  if (Object.keys(errors).length) return { ok: false, message: "Check the highlighted fields.", errors, values };
  const supabase = await createClient();
  for (const u of updates) {
    const { error } = await supabase
      .from("material_categories")
      .update({ default_waste_pct: u.pct })
      .eq("id", u.id)
      .eq("shop_id", shopId);
    if (error) return { ok: false, message: friendlyDbError(error.message), values };
  }
  revalidatePath("/settings");
  return { ok: true, message: "Waste % saved." };
}
