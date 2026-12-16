import { describe, expect, it } from "vitest";
import { addMember, admin, makeCustomer, makeJob, makeShop } from "./helpers";

async function shopWithJob() {
  const shop = await makeShop();
  const customerId = await makeCustomer(shop.owner.client, shop.shopId);
  const job = await makeJob(shop.owner.client, shop.shopId, customerId);
  return { ...shop, job };
}

async function newProof(client: Awaited<ReturnType<typeof makeShop>>["owner"]["client"], shopId: string, jobId: string) {
  const { data, error } = await client
    .from("proofs")
    .insert({ shop_id: shopId, job_id: jobId, artwork_width_mm: 2400, artwork_height_mm: 600 })
    .select("id, revision, status, locked")
    .single();
  if (error) throw error;
  return data;
}

async function addItem(client: Awaited<ReturnType<typeof makeShop>>["owner"]["client"], shopId: string, proofId: string) {
  return client
    .from("sign_items")
    .insert({ shop_id: shopId, proof_id: proofId, name: "Fascia", width_mm: 2400, height_mm: 600 })
    .select("id")
    .single();
}

/** Phase 3 does this through the approval link; here we use the admin key to simulate it. */
async function approve(proofId: string) {
  const { error } = await admin.from("proofs").update({ status: "approved", locked: true }).eq("id", proofId);
  if (error) throw error;
}

describe("proof revisions", () => {
  it("go A, B, C per job", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await newProof(owner.client, shopId, job.id);
    const b = await newProof(owner.client, shopId, job.id);
    expect([a.revision, b.revision]).toEqual(["A", "B"]);
    const other = await makeJob(owner.client, shopId, await makeCustomer(owner.client, shopId));
    expect((await newProof(owner.client, shopId, other.id)).revision).toBe("A");
  });

  it("never share a letter, even when started at the same moment", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const proofs = await Promise.all(Array.from({ length: 6 }, () => newProof(owner.client, shopId, job.id)));
    expect(proofs.map((p) => p.revision).sort()).toEqual(["A", "B", "C", "D", "E", "F"]);
  });

  it("a new revision copies the signs and materials from the one before", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await newProof(owner.client, shopId, job.id);
    const item = await addItem(owner.client, shopId, a.id);
    await owner.client
      .from("sign_item_materials")
      .insert({ shop_id: shopId, sign_item_id: item.data!.id, material_name: "Cast vinyl", coverage: "lettering", colour_code: "951-031" })
      .throwOnError();

    const { data: bId, error } = await owner.client.rpc("new_proof_revision", { p_job: job.id, p_copy_from: a.id });
    expect(error).toBeNull();
    const b = await owner.client
      .from("proofs")
      .select("revision, artwork_width_mm, sign_items(name, sign_item_materials(material_name, colour_code))")
      .eq("id", bId!)
      .single();
    expect(b.data?.revision).toBe("B");
    expect(Number(b.data?.artwork_width_mm)).toBe(2400);
    expect(b.data?.sign_items).toEqual([
      { name: "Fascia", sign_item_materials: [{ material_name: "Cast vinyl", colour_code: "951-031" }] },
    ]);
  });
});

describe("locked proofs", () => {
  it("an approved revision can't be edited", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await newProof(owner.client, shopId, job.id);
    await approve(a.id);
    const r = await owner.client.from("proofs").update({ artwork_width_mm: 1000 }).eq("id", a.id);
    expect(r.error?.message).toMatch(/locked/i);
    const unlock = await owner.client.from("proofs").update({ locked: false }).eq("id", a.id);
    expect(unlock.error?.message).toMatch(/locked/i);
  });

  it("an approved revision's signs and materials can't be changed", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await newProof(owner.client, shopId, job.id);
    const item = await addItem(owner.client, shopId, a.id);
    await approve(a.id);
    expect((await addItem(owner.client, shopId, a.id)).error?.message).toMatch(/locked/i);
    const edit = await owner.client.from("sign_items").update({ width_mm: 1 }).eq("id", item.data!.id);
    expect(edit.error?.message).toMatch(/locked/i);
    const del = await owner.client.from("sign_items").delete().eq("id", item.data!.id);
    expect(del.error?.message).toMatch(/locked/i);
  });

  it("an approved revision can't be deleted, a draft can", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await newProof(owner.client, shopId, job.id);
    const b = await newProof(owner.client, shopId, job.id);
    await approve(a.id);
    expect((await owner.client.from("proofs").delete().eq("id", a.id)).error?.message).toMatch(/draft/i);
    expect((await owner.client.from("proofs").delete().eq("id", b.id)).error).toBeNull();
  });

  it("an approved proof still stops its job being deleted, but a whole shop can go (demo shops)", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await newProof(owner.client, shopId, job.id);
    await approve(a.id);
    expect((await admin.from("jobs").delete().eq("id", job.id)).error?.message).toMatch(/draft/i);
    expect((await admin.from("shops").delete().eq("id", shopId)).error).toBeNull();
    expect((await admin.from("proofs").select("id").eq("id", a.id)).data).toEqual([]);
  });

  it("editing an approved proof means starting the next revision", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await newProof(owner.client, shopId, job.id);
    await approve(a.id);
    const { data: bId } = await owner.client.rpc("new_proof_revision", { p_job: job.id, p_copy_from: a.id });
    const b = await owner.client.from("proofs").update({ artwork_width_mm: 1800 }).eq("id", bId!).select("revision, locked").single();
    expect(b.data).toEqual({ revision: "B", locked: false });
  });

  it("an approved proof can only change by being superseded", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await newProof(owner.client, shopId, job.id);
    await approve(a.id);
    const r = await owner.client.from("proofs").update({ status: "superseded" }).eq("id", a.id).select("status").single();
    expect(r.data?.status).toBe("superseded");
  });

  it("a job can move to Approved once it has an approved proof", async () => {
    const { owner, shopId, job } = await shopWithJob();
    await owner.client.from("jobs").update({ status: "proofing" }).eq("id", job.id).throwOnError();
    const a = await newProof(owner.client, shopId, job.id);
    await approve(a.id);
    const r = await owner.client.from("jobs").update({ status: "approved" }).eq("id", job.id);
    expect(r.error).toBeNull();
  });
});

describe("who can see and make proofs", () => {
  it("another shop can't see or add proofs", async () => {
    const mine = await shopWithJob();
    const theirs = await makeShop();
    await newProof(mine.owner.client, mine.shopId, mine.job.id);
    const r = await theirs.owner.client.from("proofs").select("id");
    expect(r.data).toEqual([]);
    const insert = await theirs.owner.client
      .from("proofs")
      .insert({ shop_id: mine.shopId, job_id: mine.job.id });
    expect(insert.error).not.toBeNull();
  });

  it("designers and office can make proofs, installers can't", async () => {
    const { shopId, job } = await shopWithJob();
    const designer = await addMember(shopId, "designer", "designer");
    const office = await addMember(shopId, "office", "office");
    const installer = await addMember(shopId, "installer", "installer");
    expect((await newProof(designer.client, shopId, job.id)).revision).toBe("A");
    expect((await newProof(office.client, shopId, job.id)).revision).toBe("B");
    await expect(newProof(installer.client, shopId, job.id)).rejects.toBeTruthy();
  });

  it("an installer sees proofs only for jobs assigned to them", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const installer = await addMember(shopId, "installer", "installer");
    const customerId = await makeCustomer(owner.client, shopId);
    const theirJob = await makeJob(owner.client, shopId, customerId, { assigned_to: installer.id });
    await newProof(owner.client, shopId, job.id);
    const visible = await newProof(owner.client, shopId, theirJob.id);
    const r = await installer.client.from("proofs").select("id");
    expect(r.data?.map((p) => p.id)).toEqual([visible.id]);
  });
});

describe("artwork files", () => {
  const file = new Blob(["%PDF-1.7 test"], { type: "application/pdf" });

  it("a shop can store and read its own artwork", async () => {
    const { owner, shopId } = await shopWithJob();
    const path = `${shopId}/test/artwork.pdf`;
    const up = await owner.client.storage.from("artwork").upload(path, file);
    expect(up.error).toBeNull();
    const down = await owner.client.storage.from("artwork").download(path);
    expect(down.error).toBeNull();
  });

  it("another shop can't read or add artwork in my folder", async () => {
    const mine = await shopWithJob();
    const theirs = await makeShop();
    const path = `${mine.shopId}/secret/artwork.pdf`;
    await mine.owner.client.storage.from("artwork").upload(path, file);
    const down = await theirs.owner.client.storage.from("artwork").download(path);
    expect(down.data).toBeNull();
    const up = await theirs.owner.client.storage.from("artwork").upload(`${mine.shopId}/evil.pdf`, file);
    expect(up.error).not.toBeNull();
  });

  it("installers can't upload artwork", async () => {
    const { shopId } = await shopWithJob();
    const installer = await addMember(shopId, "installer", "installer");
    const up = await installer.client.storage.from("artwork").upload(`${shopId}/x.pdf`, file);
    expect(up.error).not.toBeNull();
  });
});
