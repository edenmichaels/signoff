import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { demoData } from "./data";

type Admin = ReturnType<typeof createAdminClient>;

function must<R extends { data: unknown; error: { message: string } | null }>(result: R, what: string): NonNullable<R["data"]> {
  if (result.error || result.data === null) throw new Error(`Couldn't add the demo ${what}: ${result.error?.message ?? "no rows"}`);
  return result.data as NonNullable<R["data"]>;
}

/** A copy of `row` without the given keys (the demo's own labels that aren't database columns). */
function without<T extends object, K extends keyof T>(row: T, ...keys: K[]): Omit<T, K> {
  const copy = { ...row };
  for (const k of keys) delete copy[k];
  return copy;
}

/**
 * Makes a new demo shop owned by the signed-in user and fills it with made-up suppliers, materials,
 * customers, jobs, quotes and draft orders. Returns the new shop's id. If anything fails, the half-made
 * shop is removed again.
 */
export async function createDemoShop(today = new Date()): Promise<string> {
  const data = demoData(today);
  const supabase = await createClient();
  const { data: shopId, error } = await supabase.rpc("create_shop", { p_name: data.shop.name });
  if (error || !shopId) throw new Error(`Couldn't make the demo shop: ${error?.message ?? "no shop"}`);

  const admin = createAdminClient();
  try {
    await fill(admin, shopId, data);
  } catch (e) {
    await deleteShopEverything(admin, shopId);
    throw e;
  }
  return shopId;
}

async function fill(admin: Admin, shopId: string, data: ReturnType<typeof demoData>) {
  must(
    await admin
      .from("shops")
      .update({ is_demo: true, address: data.shop.address, labour_rate_minor: data.shop.labour_rate_minor, markup_pct: data.shop.markup_pct, deposit_percent: data.shop.deposit_percent })
      .eq("id", shopId)
      .select("id"),
    "shop settings",
  );

  const categories = must(await admin.from("material_categories").select("id, name").eq("shop_id", shopId), "categories");
  const categoryId = new Map(categories.map((c) => [c.name, c.id]));

  const suppliers = must(
    await admin
      .from("suppliers")
      .insert(data.suppliers.map((s) => ({ ...without(s, "key"), shop_id: shopId, notes: "Made-up supplier for the demo." })))
      .select("id, name"),
    "suppliers",
  );
  const supplierByName = new Map(suppliers.map((s) => [s.name, s.id]));
  const supplierId = new Map(data.suppliers.map((s) => [s.key, supplierByName.get(s.name)!]));

  const products = must(
    await admin
      .from("products")
      .insert(
        data.products.map((p) => ({
          ...without(p, "key", "category", "supplier"),
          shop_id: shopId,
          category_id: categoryId.get(p.category)!,
          supplier_id: supplierId.get(p.supplier)!,
        })),
      )
      .select("id, name"),
    "materials",
  );
  const productByName = new Map(products.map((p) => [p.name, p.id]));
  const productId = new Map(data.products.map((p) => [p.key, productByName.get(p.name)!]));

  const customers = must(
    await admin
      .from("customers")
      .insert(data.customers.map((c) => ({ ...without(c, "key", "sites"), shop_id: shopId })))
      .select("id, name"),
    "customers",
  );
  const customerByName = new Map(customers.map((c) => [c.name, c.id]));
  const customerId = new Map(data.customers.map((c) => [c.key, customerByName.get(c.name)!]));

  const siteRows = data.customers.flatMap((c) => c.sites.map((address) => ({ shop_id: shopId, customer_id: customerId.get(c.key)!, address })));
  const sites = must(await admin.from("sites").insert(siteRows).select("id, customer_id, address"), "sites");
  const siteId = (customerKey: string, index: number | null) => {
    if (index === null) return null;
    const c = data.customers.find((x) => x.key === customerKey)!;
    return sites.find((s) => s.customer_id === customerId.get(customerKey) && s.address === c.sites[index])?.id ?? null;
  };

  // One at a time so job numbers run in board order.
  const jobIds: string[] = [];
  for (const j of data.jobs) {
    const row = must(
      await admin
        .from("jobs")
        .insert({ ...without(j, "customer", "site", "quote"), shop_id: shopId, customer_id: customerId.get(j.customer)!, site_id: siteId(j.customer, j.site) })
        .select("id")
        .single(),
      "jobs",
    );
    jobIds.push(row.id);
  }

  const quoted = data.jobs.map((j, i) => ({ job: j, id: jobIds[i] })).filter((x) => x.job.quote.length > 0);
  const quotes = must(
    await admin
      .from("quotes")
      .insert(quoted.map((q) => ({ shop_id: shopId, job_id: q.id, labour_rate_minor: data.shop.labour_rate_minor, markup_pct: data.shop.markup_pct, tax_rate: 10 })))
      .select("id, job_id"),
    "quotes",
  );
  const quoteId = new Map(quotes.map((q) => [q.job_id, q.id]));
  must(
    await admin
      .from("quote_lines")
      .insert(
        quoted.flatMap((q) =>
          q.job.quote.map((l, position) => ({
            ...without(l, "product", "vinyl_product"),
            position,
            shop_id: shopId,
            quote_id: quoteId.get(q.id)!,
            product_id: l.product ? productId.get(l.product)! : null,
            vinyl_product_id: l.vinyl_product ? productId.get(l.vinyl_product)! : null,
          })),
        ),
      )
      .select("id"),
    "quote lines",
  );

  for (const o of data.orders) {
    const order = must(
      await admin.from("material_orders").insert({ shop_id: shopId, supplier_id: supplierId.get(o.supplier)!, notes: o.notes }).select("id").single(),
      "orders",
    );
    must(
      await admin
        .from("material_order_lines")
        .insert(o.lines.map((l) => ({ ...without(l, "product"), shop_id: shopId, order_id: order.id, product_id: productId.get(l.product)! })))
        .select("id"),
      "order lines",
    );
  }
}

const BUCKETS = ["artwork", "shop-assets", "job-photos"] as const;

/** Every file path under a folder, looking a few folders deep. */
async function listFiles(admin: Admin, bucket: string, folder: string, depth = 0): Promise<string[]> {
  const { data } = await admin.storage.from(bucket).list(folder, { limit: 1000 });
  const paths: string[] = [];
  for (const item of data ?? []) {
    const path = `${folder}/${item.name}`;
    if (item.id) paths.push(path);
    else if (depth < 4) paths.push(...(await listFiles(admin, bucket, path, depth + 1)));
  }
  return paths;
}

/** Removes a shop, everything in it and its uploaded files. */
async function deleteShopEverything(admin: Admin, shopId: string) {
  for (const bucket of BUCKETS) {
    const files = await listFiles(admin, bucket, shopId);
    if (files.length) await admin.storage.from(bucket).remove(files);
  }
  const { error } = await admin.from("shops").delete().eq("id", shopId);
  if (error) throw new Error(`Couldn't delete the demo shop: ${error.message}`);
}

/**
 * Deletes a demo shop the signed-in user owns. Refuses real shops, so a real shop can never be
 * removed this way.
 */
export async function deleteDemoShop(shopId: string, userId: string): Promise<void> {
  const admin = createAdminClient();
  const { data: shop } = await admin.from("shops").select("id, is_demo").eq("id", shopId).maybeSingle();
  if (!shop?.is_demo) throw new Error("Only a demo shop can be deleted here.");
  const { data: member } = await admin.from("shop_members").select("role").eq("shop_id", shopId).eq("user_id", userId).maybeSingle();
  if (member?.role !== "owner") throw new Error("Only the demo shop's owner can delete it.");
  await deleteShopEverything(admin, shopId);
}
