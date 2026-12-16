"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { setActiveShop } from "@/lib/data/active-shop";
import { getCurrentUser } from "@/lib/data/session";

/** Opens another shop this person belongs to (for example their demo shop). */
export async function switchShop(shopId: string): Promise<void> {
  const { memberships } = await getCurrentUser();
  if (!memberships.some((m) => m.shop.id === shopId)) return;
  await setActiveShop(shopId);
  revalidatePath("/", "layout");
  redirect("/jobs");
}
