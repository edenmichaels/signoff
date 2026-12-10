"use server";

import { z } from "zod";
import { requireShop } from "@/lib/data/session";
import { runSearch, type SearchResult } from "@/lib/search/run";
import { createClient } from "@/lib/supabase/server";

const querySchema = z.string().max(500);

/** Search box in the header. Role and shop come from the session, never from the browser. */
export async function searchEverything(q: string): Promise<SearchResult> {
  const parsed = querySchema.safeParse(q);
  if (!parsed.success) return { ok: false, query: "", message: "That search is too long. Try a shorter one." };
  const { id, active } = await requireShop();
  const supabase = await createClient();
  return runSearch(supabase, { role: active.role, shopId: active.shop.id, userId: id }, parsed.data);
}
