import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Full-access Supabase client for the server only (customer approval page, reminders).
 * Never import this into browser code. Needs SUPABASE_SECRET_KEY.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) {
    throw new Error(
      "SUPABASE_SECRET_KEY is missing. Add it in Vercel (Settings > Environment Variables) and in .env.local.",
    );
  }
  return createClient<Database>(getPublicEnv().supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
