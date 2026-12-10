import type { Metadata } from "next";
import Link from "next/link";
import { HelpTip, HintBar } from "@/components/help";
import { EmptyTruck } from "@/components/illustrations";
import { redirect } from "next/navigation";
import { requireShop } from "@/lib/data/session";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { setFavourite } from "../actions";

export const metadata: Metadata = { title: "Suppliers" };

export default async function SuppliersPage() {
  const { active } = await requireShop();
  if (!can.manageMaterials(active.role)) redirect("/materials");
  const supabase = await createClient();
  const { data: suppliers } = await supabase
    .from("suppliers")
    .select("id, name, branch, phone, email, favourite, products(count)")
    .eq("shop_id", active.shop.id)
    .order("favourite", { ascending: false })
    .order("name");

  return (
    <main className="page">
      <Link href="/materials" className="text-accent underline">
        ← Materials
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Suppliers</h1>
        <div className="flex gap-2">
          <Link href="/materials/suppliers/find" className="btn-secondary">
            Find suppliers nearby
          </Link>
          <Link href="/materials/import" className="btn-secondary">
            Import from a spreadsheet
          </Link>
          <Link href="/materials/suppliers/new" className="btn-primary">
            Add supplier
          </Link>
        </div>
      </div>
      <HintBar
        id="suppliers"
        next={suppliers && suppliers.length > 0 ? undefined : "Add your first supplier, import a list, or find them on the map."}
      >
        Places you buy from. Each needs a phone and an orders email so orders can be sent.
      </HintBar>
      {suppliers && suppliers.length > 0 ? (
        <p className="flex items-center gap-1.5 text-sm text-muted">
          <span>★ = favourite. Tap the number of products to see them.</span>
          <HelpTip label="a favourite">Favourite suppliers show first in every supplier list. Tap the star to add or remove one.</HelpTip>
        </p>
      ) : null}
      {suppliers && suppliers.length > 0 ? (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
                <th>
                  <span className="sr-only">Favourite</span>
                </th>
                <th>Supplier</th>
                <th>Phone</th>
                <th>Orders email</th>
                <th>Products</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((s) => (
                <tr key={s.id}>
                  <td>
                    <form action={setFavourite.bind(null, s.id, !s.favourite)}>
                      <button
                        type="submit"
                        className={`text-2xl leading-none ${s.favourite ? "text-amber-500" : "text-stone-400 hover:text-amber-500"}`}
                        aria-label={s.favourite ? `Unstar ${s.name}` : `Star ${s.name} as a favourite`}
                        aria-pressed={s.favourite}
                      >
                        {s.favourite ? "★" : "☆"}
                      </button>
                    </form>
                  </td>
                  <td>
                    <Link href={`/materials/suppliers/${s.id}`} className="font-semibold text-accent underline-offset-2 hover:underline">
                      {s.name}
                    </Link>
                    {s.branch ? <span className="text-muted"> ({s.branch})</span> : null}
                  </td>
                  <td>
                    <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="underline-offset-2 hover:underline">
                      {s.phone}
                    </a>
                  </td>
                  <td>{s.email}</td>
                  <td>
                    <Link href={`/materials?supplier=${s.id}`} className="underline-offset-2 hover:underline">
                      {s.products?.[0]?.count ?? 0}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card flex flex-col items-center gap-2 text-center">
          <EmptyTruck />
          <p className="font-semibold">No suppliers yet.</p>
          <p className="text-muted">Add your first supplier or import a list. You need a phone number and orders email for each one.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/materials/suppliers/new" className="btn-primary">
              Add your first supplier
            </Link>
            <Link href="/materials/import" className="btn-secondary">
              Import a list
            </Link>
            <Link href="/materials/suppliers/find" className="btn-secondary">
              Find them on the map
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
