import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireShop } from "@/lib/data/session";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Suppliers" };

export default async function SuppliersPage() {
  const { active } = await requireShop();
  if (!can.manageMaterials(active.role)) redirect("/materials");
  const supabase = await createClient();
  const { data: suppliers } = await supabase
    .from("suppliers")
    .select("id, name, branch, phone, email, products(count)")
    .eq("shop_id", active.shop.id)
    .order("name");

  return (
    <main className="page">
      <Link href="/materials" className="text-accent underline">
        ← Materials
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Suppliers</h1>
        <div className="flex gap-2">
          <Link href="/materials/import" className="btn-secondary">
            Import from a spreadsheet
          </Link>
          <Link href="/materials/suppliers/new" className="btn-primary">
            Add supplier
          </Link>
        </div>
      </div>
      {suppliers && suppliers.length > 0 ? (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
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
        <div className="card text-center">
          <p className="font-semibold">No suppliers yet.</p>
          <p className="text-muted">Add the places you buy vinyl, ACM and fixings from, with a phone number and orders email.</p>
        </div>
      )}
    </main>
  );
}
