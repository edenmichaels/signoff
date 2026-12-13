import { createClient } from "@supabase/supabase-js";
import type { Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

export const admin = createClient(process.env.SUPABASE_TEST_URL!, process.env.SUPABASE_TEST_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** Signs a brand-new user in through the real magic-link callback. */
export async function signInNewUser(page: Page, label: string) {
  const email = `${label}-${randomUUID().slice(0, 8)}@test.local`;
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw error;
  const tokenHash = data.properties.hashed_token;
  await page.goto(`/auth/callback?token_hash=${tokenHash}&type=email&next=/jobs`);
  return { email, id: data.user.id };
}

export async function createShopThroughUi(page: Page, name: string) {
  await page.waitForURL(/\/onboarding$/);
  // By role, so the "?" help button next to the field (labelled "What is Shop name?") isn't matched too.
  await page.getByRole("textbox", { name: "Shop name" }).fill(name);
  await page.getByRole("button", { name: "Create shop" }).click();
  await page.waitForURL(/\/jobs$/);
}
