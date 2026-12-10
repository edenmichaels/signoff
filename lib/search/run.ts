import "server-only";

import type { Role } from "@/lib/shops/roles";
import { can } from "@/lib/shops/roles";
import type { createClient } from "@/lib/supabase/server";
import { SEARCH_LABELS, SEARCH_LIMIT, normaliseSearch, productHref, searchKindsFor, type SearchGroup, type SearchItem, type SearchKind } from "./groups";
import { containsPattern, ilikeAny } from "./like";

export type SearchResult = { ok: true; query: string; groups: SearchGroup[] } | { ok: false; query: string; message: string };

type Who = { role: Role; shopId: string; userId: string };
type Supabase = Awaited<ReturnType<typeof createClient>>;

const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ");

/** Searches everything this role may see in the active shop, up to SEARCH_LIMIT per group. Empty groups are left out. */
export async function runSearch(supabase: Supabase, who: Who, q: unknown): Promise<SearchResult> {
  const query = normaliseSearch(q);
  if (!query) return { ok: true, query, groups: [] };

  const loaders: Record<SearchKind, () => Promise<SearchItem[]>> = {
    jobs: async () => {
      let request = supabase
        .from("jobs")
        .select("id, job_number, title, customer:customers(name)")
        .eq("shop_id", who.shopId)
        .or(ilikeAny(["job_number", "title"], query));
      // Same as the jobs page: installers only see jobs assigned to them.
      if (!can.seeAllJobs(who.role)) request = request.eq("assigned_to", who.userId);
      const { data, error } = await request.order("created_at", { ascending: false }).limit(SEARCH_LIMIT);
      if (error) throw error;
      return data.map((j) => ({ id: j.id, href: `/jobs/${j.id}`, title: `${j.job_number} ${j.title}`, detail: j.customer?.name ?? "" }));
    },
    customers: async () => {
      const { data, error } = await supabase
        .from("customers")
        .select("id, name, contact_name, phone, email")
        .eq("shop_id", who.shopId)
        .or(ilikeAny(["name", "contact_name", "phone", "email"], query))
        .order("name")
        .limit(SEARCH_LIMIT);
      if (error) throw error;
      return data.map((c) => ({ id: c.id, href: `/customers/${c.id}`, title: c.name, detail: join(c.contact_name, c.phone, c.email) }));
    },
    sites: async () => {
      const { data, error } = await supabase
        .from("sites")
        .select("id, address, customer_id, customer:customers(name)")
        .eq("shop_id", who.shopId)
        .ilike("address", containsPattern(query))
        .order("address")
        .limit(SEARCH_LIMIT);
      if (error) throw error;
      return data.map((s) => ({ id: s.id, href: `/customers/${s.customer_id}`, title: s.address, detail: s.customer?.name ?? "" }));
    },
    products: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, colour_code, colour_name, category_id, active")
        .eq("shop_id", who.shopId)
        .or(ilikeAny(["name", "colour_code"], query))
        .order("active", { ascending: false })
        .order("name")
        .limit(SEARCH_LIMIT);
      if (error) throw error;
      return data.map((p) => ({
        id: p.id,
        href: productHref(who.role, p),
        title: p.name,
        detail: join(p.colour_code, p.colour_name, p.active ? null : "Hidden"),
      }));
    },
    suppliers: async () => {
      const { data, error } = await supabase
        .from("suppliers")
        .select("id, name, branch")
        .eq("shop_id", who.shopId)
        .ilike("name", containsPattern(query))
        .order("name")
        .limit(SEARCH_LIMIT);
      if (error) throw error;
      return data.map((s) => ({ id: s.id, href: `/materials/suppliers/${s.id}`, title: s.name, detail: s.branch ?? "" }));
    },
  };

  try {
    const kinds = searchKindsFor(who.role);
    const found = await Promise.all(kinds.map(async (kind) => ({ kind, label: SEARCH_LABELS[kind], items: await loaders[kind]() })));
    return { ok: true, query, groups: found.filter((g) => g.items.length > 0) };
  } catch {
    return { ok: false, query, message: "Search didn't work. Check your internet connection and try again." };
  }
}
