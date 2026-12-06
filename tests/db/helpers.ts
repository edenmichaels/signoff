import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

/**
 * Database tests run against the LOCAL Supabase started with `npx supabase start`.
 * They never touch your real project.
 */
const url = process.env.SUPABASE_TEST_URL ?? "http://127.0.0.1:54321";
const publishableKey = process.env.SUPABASE_TEST_PUBLISHABLE_KEY ?? "";
const secretKey = process.env.SUPABASE_TEST_SECRET_KEY ?? "";

if (!publishableKey || !secretKey) {
  throw new Error(
    "Database tests need a local Supabase. Run `npx supabase start`, then `npm run test:db`.",
  );
}

export const admin = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export function anonClient(): SupabaseClient {
  return createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type TestUser = { id: string; email: string; client: SupabaseClient };

export async function makeUser(label: string): Promise<TestUser> {
  const email = `${label}-${randomUUID().slice(0, 8)}@test.local`;
  const password = `pw-${randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw error ?? new Error("no user");
  const client = anonClient();
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { id: data.user.id, email, client };
}

/** Creates a shop owned by a new user, the same way the app does. */
export async function makeShop(name = "Test Signs") {
  const owner = await makeUser("owner");
  const { data, error } = await owner.client.rpc("create_shop", {
    p_name: name,
    p_currency: "AUD",
    p_tax_name: "GST",
    p_tax_rate: 10,
    p_units: "mm",
  });
  if (error) throw error;
  return { owner, shopId: data as string };
}

/** Adds a user to a shop with a role (directly, as the database admin). */
export async function addMember(shopId: string, label: string, role: string) {
  const user = await makeUser(label);
  const { error } = await admin.from("shop_members").insert({ shop_id: shopId, user_id: user.id, role });
  if (error) throw error;
  return user;
}

export async function makeCustomer(client: SupabaseClient, shopId: string, name = "Acme Cafe") {
  const { data, error } = await client
    .from("customers")
    .insert({ shop_id: shopId, name })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function makeJob(
  client: SupabaseClient,
  shopId: string,
  customerId: string,
  extra: Record<string, unknown> = {},
) {
  const { data, error } = await client
    .from("jobs")
    .insert({ shop_id: shopId, customer_id: customerId, title: "Shopfront sign", ...extra })
    .select("id, job_number, status")
    .single();
  if (error) throw error;
  return data as { id: string; job_number: string; status: string };
}
