import { describe, expect, it } from "vitest";
import { addMember, admin, makeCustomer, makeJob, makeShop } from "./helpers";

type Shop = Awaited<ReturnType<typeof makeShop>>;

async function category(shop: Shop, name: string) {
  const { data } = await shop.owner.client.from("material_categories").select("id").eq("shop_id", shop.shopId).eq("name", name).single();
  return data!.id as string;
}

async function supplier(shop: Shop, name = "Sign Supplies Co") {
  const { data, error } = await shop.owner.client
    .from("suppliers")
    .insert({ shop_id: shop.shopId, name, phone: "07 3000 0000", email: "orders@example.test" })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

async function product(shop: Shop, supplierId: string, name = "Cast vinyl white", priceMinor = 1299) {
  const { data, error } = await shop.owner.client
    .from("products")
    .insert({
      shop_id: shop.shopId,
      category_id: await category(shop, "Vinyl"),
      supplier_id: supplierId,
      name,
      roll_width_mm: 610,
      roll_length_m: 25,
      price_minor: priceMinor,
      price_unit: "per_lm",
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

async function jobNeeding(shop: Shop, lines: { productId: string; qty: number; inRack?: boolean }[]) {
  const customerId = await makeCustomer(shop.owner.client, shop.shopId);
  const job = await makeJob(shop.owner.client, shop.shopId, customerId);
  const { error } = await shop.owner.client.from("job_materials").insert(
    lines.map((l) => ({ shop_id: shop.shopId, job_id: job.id, product_id: l.productId, qty: l.qty, unit: "lm", in_rack: l.inRack ?? false })),
  );
  if (error) throw error;
  return job;
}

describe("material categories", () => {
  it("every new shop starts with the standard categories", async () => {
    const shop = await makeShop();
    const { data } = await shop.owner.client.from("material_categories").select("name, sold_by").eq("shop_id", shop.shopId);
    expect(data).toHaveLength(16);
    expect(data).toContainEqual({ name: "ACM", sold_by: "sheet" });
    expect(data).toContainEqual({ name: "Aluminium lengths", sold_by: "length" });
  });
});

describe("suppliers", () => {
  it("can't be saved without a phone number and an email", async () => {
    const shop = await makeShop();
    const noPhone = await shop.owner.client.from("suppliers").insert({ shop_id: shop.shopId, name: "A", phone: "", email: "a@b.co" });
    expect(noPhone.error).not.toBeNull();
    const noEmail = await shop.owner.client.from("suppliers").insert({ shop_id: shop.shopId, name: "A", phone: "0400 000 000", email: "" });
    expect(noEmail.error).not.toBeNull();
    const badEmail = await shop.owner.client.from("suppliers").insert({ shop_id: shop.shopId, name: "A", phone: "0400 000 000", email: "nope" });
    expect(badEmail.error).not.toBeNull();
    expect(await supplier(shop)).toBeTruthy();
  });
});

describe("products", () => {
  it("designers can read them but not change them; installers and other shops can't see them", async () => {
    const shop = await makeShop();
    const p = await product(shop, await supplier(shop));
    const designer = await addMember(shop.shopId, "designer", "designer");
    const installer = await addMember(shop.shopId, "installer", "installer");
    const rival = await makeShop("Rival");
    expect((await designer.client.from("products").select("id").eq("id", p)).data).toHaveLength(1);
    const upd = await designer.client.from("products").update({ price_minor: 1 }).eq("id", p).select();
    expect(upd.data ?? []).toHaveLength(0);
    expect((await installer.client.from("products").select("id").eq("id", p)).data).toEqual([]);
    expect((await rival.owner.client.from("products").select("id").eq("id", p)).data).toEqual([]);
  });

  it("remember when the price last changed", async () => {
    const shop = await makeShop();
    const p = await product(shop, await supplier(shop));
    const { data: before } = await admin.from("products").select("price_updated_at").eq("id", p).single();
    await new Promise((r) => setTimeout(r, 50));
    await shop.owner.client.from("products").update({ price_minor: 1500 }).eq("id", p);
    const { data: after } = await admin.from("products").select("price_updated_at").eq("id", p).single();
    expect(new Date(after!.price_updated_at).getTime()).toBeGreaterThan(new Date(before!.price_updated_at).getTime());
  });
});

describe("rack check and draft orders", () => {
  it("rack-ticked lines stay off the order", async () => {
    const shop = await makeShop();
    const s = await supplier(shop);
    const vinyl = await product(shop, s);
    const acm = await product(shop, s, "Black vinyl");
    const job = await jobNeeding(shop, [
      { productId: vinyl, qty: 2.4, inRack: true },
      { productId: acm, qty: 1.1 },
    ]);
    const { error } = await shop.owner.client.rpc("add_job_to_draft_orders", { p_job: job.id });
    expect(error).toBeNull();
    const { data: lines } = await shop.owner.client.from("material_order_lines").select("product_id, qty");
    expect(lines).toEqual([{ product_id: acm, qty: 1.1 }]);
  });

  it("two jobs needing the same product from one supplier merge into one order line", async () => {
    const shop = await makeShop();
    const s = await supplier(shop);
    const vinyl = await product(shop, s, "Cast vinyl white", 1000);
    const j1 = await jobNeeding(shop, [{ productId: vinyl, qty: 2.4 }]);
    const j2 = await jobNeeding(shop, [{ productId: vinyl, qty: 1.1 }]);
    await shop.owner.client.rpc("add_job_to_draft_orders", { p_job: j1.id });
    await shop.owner.client.rpc("add_job_to_draft_orders", { p_job: j2.id });
    const { data: orders } = await shop.owner.client.from("material_orders").select("id, status");
    expect(orders).toHaveLength(1);
    const { data: lines } = await shop.owner.client.from("material_order_lines").select("qty, line_total_minor");
    expect(lines).toEqual([{ qty: 3.5, line_total_minor: 3500 }]);
    // Running it again doesn't double up
    await shop.owner.client.rpc("add_job_to_draft_orders", { p_job: j1.id });
    const { data: again } = await shop.owner.client.from("material_order_lines").select("qty");
    expect(again).toEqual([{ qty: 3.5 }]);
  });

  it("one draft order per supplier", async () => {
    const shop = await makeShop();
    const a = await product(shop, await supplier(shop, "A"), "Vinyl A");
    const b = await product(shop, await supplier(shop, "B"), "Vinyl B");
    const job = await jobNeeding(shop, [{ productId: a, qty: 1 }, { productId: b, qty: 1 }]);
    await shop.owner.client.rpc("add_job_to_draft_orders", { p_job: job.id });
    const { data: orders } = await shop.owner.client.from("material_orders").select("supplier_id");
    expect(orders).toHaveLength(2);
  });

  it("a sent order's lines can't change", async () => {
    const shop = await makeShop();
    const vinyl = await product(shop, await supplier(shop));
    const job = await jobNeeding(shop, [{ productId: vinyl, qty: 1 }]);
    await shop.owner.client.rpc("add_job_to_draft_orders", { p_job: job.id });
    const { data: order } = await shop.owner.client.from("material_orders").select("id").single();
    const sent = await shop.owner.client
      .from("material_orders")
      .update({ status: "sent", sent_via: "email", sent_at: new Date().toISOString() })
      .eq("id", order!.id);
    expect(sent.error).toBeNull();
    const upd = await shop.owner.client.from("material_order_lines").update({ qty: 9 }).eq("order_id", order!.id);
    expect(upd.error?.message).toMatch(/has been sent/);
  });

  it("designers and installers can't place orders", async () => {
    const shop = await makeShop();
    const vinyl = await product(shop, await supplier(shop));
    const job = await jobNeeding(shop, [{ productId: vinyl, qty: 1 }]);
    const designer = await addMember(shop.shopId, "designer", "designer");
    expect((await designer.client.rpc("add_job_to_draft_orders", { p_job: job.id })).error).not.toBeNull();
  });
});

describe("products on proofs", () => {
  it("a proof material can't point at another shop's product", async () => {
    const shop = await makeShop();
    const rival = await makeShop("Rival");
    const theirs = await product(rival, await supplier(rival));
    const customerId = await makeCustomer(shop.owner.client, shop.shopId);
    const job = await makeJob(shop.owner.client, shop.shopId, customerId);
    const { data: proof } = await shop.owner.client
      .from("proofs")
      .insert({ shop_id: shop.shopId, job_id: job.id })
      .select("id")
      .single();
    const { data: item } = await shop.owner.client
      .from("sign_items")
      .insert({ shop_id: shop.shopId, proof_id: proof!.id, name: "A", width_mm: 100, height_mm: 100 })
      .select("id")
      .single();
    const { error } = await shop.owner.client
      .from("sign_item_materials")
      .insert({ shop_id: shop.shopId, sign_item_id: item!.id, material_name: "X", product_id: theirs });
    expect(error).not.toBeNull();
  });
});
