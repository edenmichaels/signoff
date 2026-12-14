import { describe, expect, it } from "vitest";
import { createApprovalToken } from "@/lib/approval/token";
import { addMember, admin, anonClient, makeCustomer, makeJob, makeShop } from "./helpers";

type Shop = Awaited<ReturnType<typeof makeShop>>;

const fascia = { sign_type: "Shopfront fascia", width_mm: 2400, height_mm: 600, qty: 1, material_name: "3 mm ACM", vinyl_m2: 0, labour_hours: 2 };
const snapshot = { lines: [{ signType: "Shopfront fascia", size: "2400 × 600 mm", qty: 1, material: "3 mm ACM" }], totalMinor: 52800 };
const visitor = { p_ip: "203.0.113.5", p_user_agent: "Mozilla/5.0 (iPhone)" };

async function quotedJob(shop: Shop) {
  const customerId = await makeCustomer(shop.owner.client, shop.shopId);
  const job = await makeJob(shop.owner.client, shop.shopId, customerId);
  const { data, error } = await shop.owner.client
    .from("quotes")
    .insert({ shop_id: shop.shopId, job_id: job.id, labour_rate_minor: 9500, markup_pct: 40, tax_rate: 10 })
    .select("id")
    .single();
  if (error) throw error;
  await shop.owner.client.from("quote_lines").insert({ shop_id: shop.shopId, quote_id: data.id, ...fascia });
  return { jobId: job.id, quoteId: data.id as string };
}

async function sendQuote(shop: Shop, quoteId: string) {
  const { token, hash } = createApprovalToken();
  const { error } = await shop.owner.client.rpc("send_quote", { p_quote: quoteId, p_snapshot: snapshot, p_token_hash: hash });
  return { token, hash, error };
}

const status = async (table: "jobs" | "quotes", id: string) => (await admin.from(table).select("status").eq("id", id).single()).data!.status;

describe("sending a quote", () => {
  it("moves an enquiry to Quoted and freezes the quote until it's changed", async () => {
    const shop = await makeShop();
    const { jobId, quoteId } = await quotedJob(shop);
    const { error } = await sendQuote(shop, quoteId);
    expect(error).toBeNull();
    expect(await status("quotes", quoteId)).toBe("sent");
    expect(await status("jobs", jobId)).toBe("quoted");

    const edit = await shop.owner.client.from("quote_lines").update({ qty: 2 }).eq("quote_id", quoteId);
    expect(edit.error?.message).toMatch(/Change the quote/);
    const rates = await shop.owner.client.from("quotes").update({ markup_pct: 10 }).eq("id", quoteId);
    expect(rates.error?.message).toMatch(/Change the quote/);

    expect((await shop.owner.client.rpc("reopen_quote", { p_quote: quoteId })).error).toBeNull();
    expect(await status("quotes", quoteId)).toBe("draft");
    expect((await shop.owner.client.from("quote_lines").update({ qty: 2 }).eq("quote_id", quoteId)).error).toBeNull();
  });

  it("refuses an empty quote, and designers can't send", async () => {
    const shop = await makeShop();
    const { quoteId } = await quotedJob(shop);
    const empty = await shop.owner.client.rpc("send_quote", { p_quote: quoteId, p_snapshot: { lines: [] }, p_token_hash: createApprovalToken().hash });
    expect(empty.error?.message).toMatch(/at least one line/);
    const designer = await addMember(shop.shopId, "designer", "designer");
    const r = await designer.client.rpc("send_quote", { p_quote: quoteId, p_snapshot: snapshot, p_token_hash: createApprovalToken().hash });
    expect(r.error?.message).toMatch(/not found/);
  });
});

describe("the customer answers online", () => {
  it("sees what was sent and accepts with their name; the job moves to Proofing", async () => {
    const shop = await makeShop();
    const { jobId, quoteId } = await quotedJob(shop);
    const { hash } = await sendQuote(shop, quoteId);
    const page = await admin.rpc("quote_page", { p_token_hash: hash });
    expect(page.data).toMatchObject({ state: "active", quote: { snapshot } });

    const noName = await admin.rpc("answer_quote", { p_token_hash: hash, p_accept: true, p_name: " ", p_comment: "", ...visitor });
    expect(noName.error?.message).toMatch(/full name/);
    const ok = await admin.rpc("answer_quote", { p_token_hash: hash, p_accept: true, p_name: "Sam Lee", p_comment: "", ...visitor });
    expect(ok.error).toBeNull();
    const { data: q } = await admin.from("quotes").select("status, answered_name, answered_via, answered_ip").eq("id", quoteId).single();
    expect(q).toEqual({ status: "accepted", answered_name: "Sam Lee", answered_via: "link", answered_ip: "203.0.113.5" });
    expect(await status("jobs", jobId)).toBe("proofing");

    const again = await admin.rpc("answer_quote", { p_token_hash: hash, p_accept: false, p_name: "Sam Lee", p_comment: "No", ...visitor });
    expect(again.error?.message).toMatch(/already been accepted/);
    expect((await admin.rpc("quote_page", { p_token_hash: hash })).data).toMatchObject({ state: "accepted" });
  });

  it("declining needs a reason; a changed quote's old link stops working", async () => {
    const shop = await makeShop();
    const { quoteId } = await quotedJob(shop);
    const first = await sendQuote(shop, quoteId);
    const second = await sendQuote(shop, quoteId);
    const old = await admin.rpc("answer_quote", { p_token_hash: first.hash, p_accept: true, p_name: "Sam Lee", p_comment: "", ...visitor });
    expect(old.error?.message).toMatch(/new link/);
    expect((await admin.rpc("quote_page", { p_token_hash: first.hash })).data).toMatchObject({ state: "revoked" });

    const noReason = await admin.rpc("answer_quote", { p_token_hash: second.hash, p_accept: false, p_name: "Sam Lee", p_comment: " ", ...visitor });
    expect(noReason.error?.message).toMatch(/why/);
    const no = await admin.rpc("answer_quote", { p_token_hash: second.hash, p_accept: false, p_name: "Sam Lee", p_comment: "Too dear", ...visitor });
    expect(no.error).toBeNull();
    expect(await status("quotes", quoteId)).toBe("declined");
  });

  it("an expired link says so; nobody signed in or anonymous can call the customer functions", async () => {
    const shop = await makeShop();
    const { quoteId } = await quotedJob(shop);
    const { hash } = await sendQuote(shop, quoteId);
    await admin.from("quote_links").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("token_hash", hash);
    expect((await admin.rpc("quote_page", { p_token_hash: hash })).data).toMatchObject({ state: "expired" });
    for (const c of [anonClient(), shop.owner.client]) {
      expect((await c.rpc("quote_page", { p_token_hash: hash })).error).not.toBeNull();
      expect((await c.rpc("answer_quote", { p_token_hash: hash, p_accept: true, p_name: "Sam Lee", p_comment: "", ...visitor })).error).not.toBeNull();
    }
  });

  it("the office can record a yes that came by phone", async () => {
    const shop = await makeShop();
    const { jobId, quoteId } = await quotedJob(shop);
    const notSent = await shop.owner.client.rpc("answer_quote_for_customer", { p_quote: quoteId, p_accept: true, p_name: "Sam Lee" });
    expect(notSent.error?.message).toMatch(/Send the quote first/);
    await sendQuote(shop, quoteId);
    expect((await shop.owner.client.rpc("answer_quote_for_customer", { p_quote: quoteId, p_accept: true, p_name: "Sam Lee (phone)" })).error).toBeNull();
    expect(await status("jobs", jobId)).toBe("proofing");
  });
});

describe("install checklist", () => {
  async function installJob() {
    const shop = await makeShop();
    const installer = await addMember(shop.shopId, "installer", "installer");
    const customerId = await makeCustomer(shop.owner.client, shop.shopId);
    const job = await makeJob(shop.owner.client, shop.shopId, customerId, { assigned_to: installer.id });
    const { error } = await installer.client
      .from("install_checklists")
      .insert({ shop_id: shop.shopId, job_id: job.id, items: [{ label: "Sign level and secure", done: false }] });
    if (error) throw error;
    return { shop, installer, jobId: job.id };
  }

  it("needs every item ticked, an After photo and an approved job before it finishes", async () => {
    const { shop, installer, jobId } = await installJob();
    const finish = () => installer.client.rpc("finish_install", { p_job: jobId });
    expect((await finish()).error?.message).toMatch(/Tick every/);
    await installer.client.from("install_checklists").update({ items: [{ label: "Sign level and secure", done: true }] }).eq("job_id", jobId);
    expect((await finish()).error?.message).toMatch(/After photo/);
    const path = `${shop.shopId}/${jobId}/after.jpg`;
    expect((await installer.client.from("job_photos").insert({ shop_id: shop.shopId, job_id: jobId, stage: "after", path })).error).toBeNull();
    expect((await finish()).error?.message).toMatch(/approved proof/);
    // Can't just set finished_at directly
    const sneaky = await installer.client.from("install_checklists").update({ finished_at: new Date().toISOString() }).eq("job_id", jobId);
    expect(sneaky.error?.message).toMatch(/Finish install/);
  });

  it("another installer can't see or tick someone else's checklist", async () => {
    const { shop, jobId } = await installJob();
    const other = await addMember(shop.shopId, "installer2", "installer");
    expect((await other.client.from("install_checklists").select("id").eq("job_id", jobId)).data).toEqual([]);
    expect((await other.client.rpc("finish_install", { p_job: jobId })).error?.message).toMatch(/not found/);
  });
});
