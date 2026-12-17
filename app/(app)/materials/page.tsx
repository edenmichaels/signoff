import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HelpTip, HintBar } from "@/components/help";
import { EmptyRoll } from "@/components/illustrations";
import { formatMoney } from "@/lib/calc/money";
import { requireShop } from "@/lib/data/session";
import { PRICE_UNIT_LABELS } from "@/lib/materials/schema";
import { productSize } from "@/lib/materials/format";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { setProductActive } from "./actions";

export const metadata: Metadata = { title: "Materials" };

export default async function MaterialsPage({ searchParams }: PageProps<"/materials">) {
  const { active } = await requireShop();
  if (!can.seeMaterials(active.role)) redirect("/jobs");
  const manage = can.manageMaterials(active.role);
  const sp = await searchParams;
  const pick = (v: unknown) => (typeof v === "string" && v ? v : null);
  const supplierFilter = pick(sp.supplier);
  const showHidden = sp.hidden === "1";

  const supabase = await createClient();
  const [{ data: categories }, { data: suppliers }] = await Promise.all([
    supabase.from("material_categories").select("id, name, sold_by").eq("shop_id", active.shop.id).order("sort"),
    supabase.from("suppliers").select("id, name").eq("shop_id", active.shop.id).order("name"),
  ]);
  // A supplier's product count links here with only the supplier: show all their products, not just the first type.
  const categoryId = pick(sp.category) ?? (supplierFilter ? null : (categories?.[0]?.id ?? null));
  const category = categories?.find((c) => c.id === categoryId) ?? null;

  let query = supabase
    .from("products")
    .select("*, supplier:suppliers(name)")
    .eq("shop_id", active.shop.id)
    .order("name")
    .limit(500);
  if (categoryId) query = query.eq("category_id", categoryId);
  if (supplierFilter) query = query.eq("supplier_id", supplierFilter);
  if (!showHidden) query = query.eq("active", true);
  const { data: products } = await query;

  const href = (params: Record<string, string | null>) => {
    const merged = { category: categoryId, supplier: supplierFilter, hidden: showHidden ? "1" : null, ...params };
    const q = new URLSearchParams(Object.entries(merged).filter((e): e is [string, string] => Boolean(e[1])));
    return `/materials?${q}`;
  };
  const dateFmt = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Brisbane", day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <main className="page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Materials</h1>
        {manage ? (
          <div className="flex flex-wrap gap-2">
            <Link href="/materials/suppliers" className="btn-secondary">
              Suppliers
            </Link>
            <Link href="/materials/import" className="btn-secondary">
              Import from a spreadsheet
            </Link>
            <Link href={`/materials/products/new${categoryId ? `?category=${categoryId}` : ""}`} className="btn-primary">
              Add product
            </Link>
          </div>
        ) : null}
      </div>

      <HintBar
        id="materials"
        next={manage ? (suppliers && suppliers.length > 0 ? "Add a product, or import your price list." : "Start by adding your suppliers.") : undefined}
      >
        Products you buy, with your buy prices. Quotes and supplier orders use these.
      </HintBar>

      <nav aria-label="Material types" className="flex flex-wrap items-center gap-1">
        {(categories ?? []).map((c) => (
          <Link
            key={c.id}
            href={href({ category: c.id })}
            aria-current={c.id === categoryId ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm font-semibold ${
              c.id === categoryId ? "border-accent bg-accent text-on-accent" : "border-line bg-surface hover:border-accent"
            }`}
          >
            {c.name}
          </Link>
        ))}
        <HelpTip label="a material type">Groups your products. Each type has its own waste % in Settings.</HelpTip>
      </nav>

      <form className="flex flex-wrap items-end gap-3" aria-label="Filter products">
        {categoryId ? <input type="hidden" name="category" value={categoryId} /> : null}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="supplier" className="font-semibold">
            Supplier
          </label>
          <select id="supplier" name="supplier" defaultValue={supplierFilter ?? ""} className="field">
            <option value="">All suppliers</option>
            {(suppliers ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1.5 pb-2">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="hidden" value="1" defaultChecked={showHidden} /> Show hidden products
          </label>
          <HelpTip label="a hidden product">
            Press Hide on an old product you don&apos;t buy any more. It leaves your lists but isn&apos;t deleted.
          </HelpTip>
        </div>
        <button type="submit" className="btn-secondary">
          Apply
        </button>
      </form>

      {products && products.length > 0 ? (
        <div className="card relative overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Supplier</th>
                <th>Supplier&apos;s code</th>
                <th>Size</th>
                <th>Buy price</th>
                <th>Price checked</th>
                {manage ? (
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className={p.active ? undefined : "opacity-60"}>
                  <td>
                    <span className="font-semibold">{p.name}</span>
                    {p.colour_name || p.colour_code ? (
                      <span className="block text-sm text-muted">{[p.colour_name, p.colour_code].filter(Boolean).join(" · ")}</span>
                    ) : null}
                    {!p.active ? <span className="block text-sm text-muted">Hidden</span> : null}
                  </td>
                  <td>{p.supplier?.name}</td>
                  <td>{p.supplier_code}</td>
                  <td>{productSize(p)}</td>
                  <td className="whitespace-nowrap">
                    {formatMoney(p.price_minor, active.shop.currency)} <span className="text-sm text-muted">{PRICE_UNIT_LABELS[p.price_unit]}</span>
                  </td>
                  <td>{dateFmt.format(new Date(p.price_updated_at))}</td>
                  {manage ? (
                    <td className="whitespace-nowrap">
                      <div className="flex gap-2">
                        <Link href={`/materials/products/${p.id}`} className="btn-secondary" aria-label={`Edit ${p.name}`}>
                          Edit
                        </Link>
                        <form action={setProductActive.bind(null, p.id, !p.active)}>
                          <button type="submit" className="btn-secondary" aria-label={`${p.active ? "Hide" : "Show"} ${p.name}`}>
                            {p.active ? "Hide" : "Show"}
                          </button>
                        </form>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card flex flex-col items-center gap-2 text-center">
          <EmptyRoll />
          <p className="font-semibold">No {category ? `${category.name} ` : ""}products yet.</p>
          {manage ? (
            suppliers && suppliers.length > 0 ? (
              <>
                <p className="text-muted">Add one, or import your price list from a spreadsheet.</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Link href={`/materials/products/new${categoryId ? `?category=${categoryId}` : ""}`} className="btn-primary">
                    Add a product
                  </Link>
                  <Link href="/materials/import" className="btn-secondary">
                    Import a price list
                  </Link>
                </div>
              </>
            ) : (
              <>
                <p className="text-muted">Every product comes from a supplier. Add your first supplier or import a list, then add their products.</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Link href="/materials/suppliers/new" className="btn-primary">
                    Add your first supplier
                  </Link>
                  <Link href="/materials/import" className="btn-secondary">
                    Import a list
                  </Link>
                </div>
              </>
            )
          ) : (
            <p className="text-muted">Ask the office to add products.</p>
          )}
        </div>
      )}
      {products && products.length > 0 ? (
        <p className="text-sm text-muted">
          Buy prices are what you pay, before tax. &quot;Price checked&quot; is when the price was last changed, so an old date may
          mean the price is out.
        </p>
      ) : null}
    </main>
  );
}
