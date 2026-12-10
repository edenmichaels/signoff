import { can, type Role } from "@/lib/shops/roles";

export const SEARCH_KINDS = ["jobs", "customers", "sites", "products", "suppliers"] as const;
export type SearchKind = (typeof SEARCH_KINDS)[number];

export const SEARCH_LABELS: Record<SearchKind, string> = {
  jobs: "Jobs",
  customers: "Customers",
  sites: "Sites",
  products: "Products",
  suppliers: "Suppliers",
};

/** Most results shown in each group. */
export const SEARCH_LIMIT = 5;
/** Longest search we run; anything after this is ignored. */
export const SEARCH_MAX_LENGTH = 100;

export type SearchItem = { id: string; href: string; title: string; detail: string };
export type SearchGroup = { kind: SearchKind; label: string; items: SearchItem[] };

/** Which groups a role may search: the same `can.*` checks the pages use. Installers only get jobs (their own). */
export function searchKindsFor(role: Role): SearchKind[] {
  return SEARCH_KINDS.filter((kind) => {
    if (kind === "customers" || kind === "sites") return can.manageCustomers(role);
    if (kind === "products") return can.seeMaterials(role);
    if (kind === "suppliers") return can.manageMaterials(role);
    return true;
  });
}

/**
 * Tidies what was typed: trims, squashes spaces, drops `*` (PostgREST treats it as a wildcard)
 * and control characters, and caps the length. Returns "" for anything that isn't text.
 */
export function normaliseSearch(q: unknown): string {
  if (typeof q !== "string") return "";
  return q
    .replace(/[\p{Cc}*]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, SEARCH_MAX_LENGTH)
    .trim();
}

/** Products open their edit page for people who can edit them; everyone else gets the materials list for that category. */
export function productHref(role: Role, product: { id: string; category_id: string; active: boolean }): string {
  if (can.manageMaterials(role)) return `/materials/products/${product.id}`;
  return `/materials?category=${product.category_id}${product.active ? "" : "&hidden=1"}`;
}

/** Results in the order they're shown, for arrow-key moving. */
export function flattenResults(groups: SearchGroup[]): SearchItem[] {
  return groups.flatMap((g) => g.items);
}

/** Next highlighted result after an arrow key, wrapping at both ends. -1 means nothing highlighted. */
export function moveActive(current: number, delta: number, count: number): number {
  if (count <= 0) return -1;
  if (current < 0) return delta > 0 ? 0 : count - 1;
  return (((current + delta) % count) + count) % count;
}
