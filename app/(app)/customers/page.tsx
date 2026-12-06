import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireShop } from "@/lib/data/session";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: PageProps<"/customers">) {
  const { active } = await requireShop();
  if (!can.manageCustomers(active.role)) redirect("/jobs");
  const q = (await searchParams).q;
  const search = typeof q === "string" ? q.trim() : "";

  const supabase = await createClient();
  let query = supabase
    .from("customers")
    .select("id, name, contact_name, phone, email")
    .eq("shop_id", active.shop.id)
    .order("name")
    .limit(200);
  if (search) {
    const like = `%${search.replace(/[%_,()]/g, "")}%`;
    query = query.or(`name.ilike.${like},contact_name.ilike.${like},email.ilike.${like},phone.ilike.${like}`);
  }
  const { data: customers } = await query;

  return (
    <main className="page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Customers</h1>
        <Link href="/customers/new" className="btn-primary">
          New customer
        </Link>
      </div>
      <form role="search" className="flex gap-2">
        <label htmlFor="q" className="sr-only">
          Search customers
        </label>
        <input id="q" name="q" defaultValue={search} placeholder="Search name, contact, phone or email" className="field flex-1" />
        <button type="submit" className="btn-secondary">
          Search
        </button>
      </form>
      {customers && customers.length > 0 ? (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Contact</th>
                <th>Phone</th>
                <th>Email</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/customers/${c.id}`} className="font-semibold text-accent underline-offset-2 hover:underline">
                      {c.name}
                    </Link>
                  </td>
                  <td>{c.contact_name}</td>
                  <td>{c.phone}</td>
                  <td>{c.email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card text-center">
          <p className="font-semibold">{search ? "No customers match that search." : "No customers yet."}</p>
          {!search ? <p className="text-muted">Add your first customer to start a job.</p> : null}
        </div>
      )}
    </main>
  );
}
