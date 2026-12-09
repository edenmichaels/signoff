import { describe, expect, it } from "vitest";
import { addMember, admin, makeCustomer, makeJob, makeShop } from "./helpers";

type Shop = Awaited<ReturnType<typeof makeShop>>;

async function quoteFor(shop: Shop) {
  const customerId = await makeCustomer(shop.owner.client, shop.shopId);
  const job = await makeJob(shop.owner.client, shop.shopId, customerId);
  const { data, error } = await shop.owner.client
    .from("quotes")
    .insert({ shop_id: shop.shopId, job_id: job.id, labour_rate_minor: 8500, markup_pct: 40, tax_rate: 10 })
    .select("id")
    .single();
  if (error) throw error;
  return { jobId: job.id, quoteId: data.id as string };
}

const fascia = { sign_type: "Shopfront fascia", width_mm: 2400, height_mm: 600, qty: 1, material_name: "3 mm ACM", vinyl_m2: 1.44, labour_hours: 2.5 };

describe("quotes", () => {
  it("the office can make a quote with lines for a job", async () => {
    const shop = await makeShop();
    const { quoteId } = await quoteFor(shop);
    const office = await addMember(shop.shopId, "office", "office");
    const { error } = await office.client.from("quote_lines").insert({ shop_id: shop.shopId, quote_id: quoteId, ...fascia });
    expect(error).toBeNull();
    const { data } = await office.client.from("quote_lines").select("sign_type, qty, labour_hours").eq("quote_id", quoteId);
    expect(data).toEqual([{ sign_type: "Shopfront fascia", qty: 1, labour_hours: 2.5 }]);
  });

  it("a job has only one quote", async () => {
    const shop = await makeShop();
    const { jobId } = await quoteFor(shop);
    const { error } = await shop.owner.client
      .from("quotes")
      .insert({ shop_id: shop.shopId, job_id: jobId, labour_rate_minor: 0, markup_pct: 0, tax_rate: 10 });
    expect(error).not.toBeNull();
  });

  it("designers, installers and other shops can't see quotes", async () => {
    const shop = await makeShop();
    const { quoteId } = await quoteFor(shop);
    await shop.owner.client.from("quote_lines").insert({ shop_id: shop.shopId, quote_id: quoteId, ...fascia });
    const designer = await addMember(shop.shopId, "designer", "designer");
    const installer = await addMember(shop.shopId, "installer", "installer");
    const other = await makeShop("Other Signs");
    for (const c of [designer.client, installer.client, other.owner.client]) {
      expect((await c.from("quotes").select("id").eq("id", quoteId)).data).toEqual([]);
      expect((await c.from("quote_lines").select("id").eq("quote_id", quoteId)).data).toEqual([]);
    }
    const { error } = await designer.client.from("quote_lines").insert({ shop_id: shop.shopId, quote_id: quoteId, ...fascia });
    expect(error).not.toBeNull();
  });

  it("a quote can't be made for another shop's job", async () => {
    const shop = await makeShop();
    const other = await makeShop("Other Signs");
    const { jobId } = await quoteFor(other);
    const { error } = await shop.owner.client
      .from("quotes")
      .insert({ shop_id: shop.shopId, job_id: jobId, labour_rate_minor: 0, markup_pct: 0, tax_rate: 10 });
    expect(error).not.toBeNull();
  });

  it("deleting a job removes its quote and lines", async () => {
    const shop = await makeShop();
    const { jobId, quoteId } = await quoteFor(shop);
    await shop.owner.client.from("quote_lines").insert({ shop_id: shop.shopId, quote_id: quoteId, ...fascia });
    await admin.from("jobs").delete().eq("id", jobId);
    expect((await admin.from("quotes").select("id").eq("id", quoteId)).data).toEqual([]);
    expect((await admin.from("quote_lines").select("id").eq("quote_id", quoteId)).data).toEqual([]);
  });
});
