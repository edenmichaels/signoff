"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/form";
import { friendlyDbError, parseForm } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { ROLES, can, type Role } from "@/lib/shops/roles";
import { inviteSchema, shopSettingsSchema } from "@/lib/shops/schema";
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
  const { proof_disclaimer, ...rest } = parsed.data;
  const { error } = await supabase
    .from("shops")
    .update({ ...rest, proof_disclaimer: proof_disclaimer ?? "Colours on screen are approximate." })
    .eq("id", shopId);
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved." };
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
