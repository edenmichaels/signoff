"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { setActiveShop } from "@/lib/data/active-shop";
import { requireShop } from "@/lib/data/session";
import { createDemoShop, deleteDemoShop } from "@/lib/demo/create";
import { can } from "@/lib/shops/roles";

const TRY_AGAIN = "Wait a minute and try again. If it keeps happening, the demo shop may be half made: delete it from its Settings page.";

/** Makes a demo shop full of made-up jobs and opens it. */
export async function makeDemoShop(): Promise<FormState> {
  const { active, memberships } = await requireShop();
  if (!can.manageShop(active.role)) return { ok: false, message: "Only a shop owner can make a demo shop." };
  const existing = memberships.find((m) => m.shop.is_demo);
  if (existing) return { ok: false, message: "You already have a demo shop. Switch to it from the menu under your shop name." };
  let shopId: string;
  try {
    shopId = await createDemoShop();
  } catch (e) {
    return { ok: false, message: `${e instanceof Error ? e.message : "Couldn't make the demo shop."} ${TRY_AGAIN}` };
  }
  await setActiveShop(shopId);
  revalidatePath("/", "layout");
  redirect("/jobs");
}

/** Throws the demo away and makes a fresh one, so the next showing starts clean. */
export async function restartDemoShop(): Promise<FormState> {
  const user = await requireShop();
  if (!user.active.shop.is_demo) return { ok: false, message: "This isn't a demo shop, so it can't be started again." };
  let shopId: string;
  try {
    await deleteDemoShop(user.active.shop.id, user.id);
    shopId = await createDemoShop();
  } catch (e) {
    return { ok: false, message: `${e instanceof Error ? e.message : "Couldn't start the demo again."} ${TRY_AGAIN}` };
  }
  await setActiveShop(shopId);
  revalidatePath("/", "layout");
  redirect("/jobs");
}

/** Deletes the demo shop you're in and goes back to your real shop. */
export async function removeDemoShop(): Promise<FormState> {
  const user = await requireShop();
  if (!user.active.shop.is_demo) return { ok: false, message: "This isn't a demo shop, so it can't be deleted here." };
  try {
    await deleteDemoShop(user.active.shop.id, user.id);
  } catch (e) {
    return { ok: false, message: `${e instanceof Error ? e.message : "Couldn't delete the demo shop."} ${TRY_AGAIN}` };
  }
  const next = user.memberships.find((m) => m.shop.id !== user.active.shop.id);
  if (next) await setActiveShop(next.shop.id);
  revalidatePath("/", "layout");
  redirect(next ? "/jobs" : "/onboarding");
}
