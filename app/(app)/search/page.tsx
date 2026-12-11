import type { Metadata } from "next";
import Link from "next/link";
import { requireShop } from "@/lib/data/session";
import { runSearch } from "@/lib/search/run";
import { createClient } from "@/lib/supabase/server";
import { SEARCH_ICONS } from "./search-icons";

export const metadata: Metadata = { title: "Search" };

/** Full search page. The header's search box opens a quick dialog instead; this is for links and browsers without JavaScript. */
export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const { id, active } = await requireShop();
  const q = (await searchParams).q;
  const supabase = await createClient();
  const result = await runSearch(supabase, { role: active.role, shopId: active.shop.id, userId: id }, q);

  return (
    <main className="page max-w-3xl">
      <h1 className="page-title">Search</h1>
      <form action="/search" role="search" className="flex flex-wrap gap-2">
        <label htmlFor="search-page-q" className="sr-only">
          Search jobs, customers, sites, products and suppliers
        </label>
        <input
          id="search-page-q"
          name="q"
          type="search"
          defaultValue={result.query}
          placeholder="Job number, customer, address, product…"
          className="field min-w-0 flex-1"
        />
        <button type="submit" className="btn-primary">
          Search
        </button>
      </form>
      {!result.ok ? (
        <p role="alert" className="text-danger">
          {result.message}
        </p>
      ) : !result.query ? (
        <p className="text-muted">Type a job number, customer name, phone number, address, product or supplier.</p>
      ) : result.groups.length === 0 ? (
        <p className="text-muted">Nothing found for “{result.query}”. Check the spelling, or try part of a name.</p>
      ) : (
        result.groups.map((group) => {
          const Icon = SEARCH_ICONS[group.kind];
          return (
            <section key={group.kind} aria-labelledby={`search-page-${group.kind}`} className="flex flex-col gap-2">
              <h2 id={`search-page-${group.kind}`} className="section-title flex items-center gap-2">
                <Icon size={20} aria-hidden="true" />
                {group.label}
              </h2>
              <ul className="card flex flex-col p-0">
                {group.items.map((item) => (
                  <li key={item.id} className="border-b border-line last:border-b-0">
                    <Link href={item.href} className="flex min-h-11 flex-col justify-center px-4 py-2 hover:bg-stone-100 dark:hover:bg-stone-700 focus-visible:outline-3 focus-visible:outline-accent">
                      <span className="font-semibold">{item.title}</span>
                      {item.detail ? <span className="text-sm text-muted">{item.detail}</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </main>
  );
}
