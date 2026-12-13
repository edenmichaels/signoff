import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/shops/roles";
import type { Tables } from "@/lib/supabase/database.types";

export const ACTIVE_SHOP_COOKIE = "signoff_shop";

export type Membership = {
  role: Role;
  shop: Tables<"shops">;
};

export type CurrentUser = {
  id: string;
  email: string;
  memberships: Membership[];
  active: Membership | null;
};

/**
 * Signed-in user, their shops and the shop they're working in. Redirects to /login if signed out.
 * Remembered for the rest of the request, so the menu and the page share one check.
 */
export const getCurrentUser = cache(async function getCurrentUser(): Promise<CurrentUser> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");

  // Join any shops that invited this email. Cheap when there's nothing to accept.
  await supabase.rpc("accept_my_invites");

  const { data: rows } = await supabase
    .from("shop_members")
    .select("role, shop:shops(*)")
    .eq("user_id", claims.sub)
    .order("created_at");

  const memberships: Membership[] = (rows ?? [])
    .filter((r) => r.shop)
    .map((r) => ({ role: r.role, shop: r.shop as Tables<"shops"> }));

  const cookieStore = await cookies();
  const wanted = cookieStore.get(ACTIVE_SHOP_COOKIE)?.value;
  const active = memberships.find((m) => m.shop.id === wanted) ?? memberships[0] ?? null;

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    memberships,
    active,
  };
});

/** Same as getCurrentUser but sends people with no shop to set one up. */
export async function requireShop(): Promise<CurrentUser & { active: Membership }> {
  const user = await getCurrentUser();
  if (!user.active) redirect("/onboarding");
  return user as CurrentUser & { active: Membership };
}
