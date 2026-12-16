import "server-only";
import { cookies } from "next/headers";
import { ACTIVE_SHOP_COOKIE } from "./session";

/** Remembers which shop this browser is working in. */
export async function setActiveShop(shopId: string) {
  (await cookies()).set(ACTIVE_SHOP_COOKIE, shopId, { path: "/", httpOnly: true, sameSite: "lax" });
}
