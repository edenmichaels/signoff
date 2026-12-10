import { describe, expect, it } from "vitest";
import { addMember, admin, makeCustomer, makeJob, makeShop } from "./helpers";

const year = new Date().getFullYear();

describe("job numbers", () => {
  it("are sequential per shop", async () => {
    const a = await makeShop();
    const b = await makeShop();
    const ca = await makeCustomer(a.owner.client, a.shopId);
    const cb = await makeCustomer(b.owner.client, b.shopId);

    const a1 = await makeJob(a.owner.client, a.shopId, ca);
    const a2 = await makeJob(a.owner.client, a.shopId, ca);
    const b1 = await makeJob(b.owner.client, b.shopId, cb);

    expect(a1.job_number).toBe(`J-${year}-0001`);
    expect(a2.job_number).toBe(`J-${year}-0002`);
    expect(b1.job_number).toBe(`J-${year}-0001`);
  });

  it("never duplicate, even when jobs are created at the same moment", async () => {
    const { owner, shopId } = await makeShop();
    const customerId = await makeCustomer(owner.client, shopId);
    const jobs = await Promise.all(
      Array.from({ length: 12 }, () => makeJob(owner.client, shopId, customerId)),
    );
    const numbers = jobs.map((j) => j.job_number).sort();
    expect(new Set(numbers).size).toBe(12);
    expect(numbers[0]).toBe(`J-${year}-0001`);
    expect(numbers[11]).toBe(`J-${year}-0012`);
  });

  it("can't be typed in or changed by hand", async () => {
    const { owner, shopId } = await makeShop();
    const customerId = await makeCustomer(owner.client, shopId);
    const job = await makeJob(owner.client, shopId, customerId, { job_number: "FAKE-1" });
    expect(job.job_number).toBe(`J-${year}-0001`);
    const r = await owner.client.from("jobs").update({ job_number: "FAKE-2" }).eq("id", job.id);
    expect(r.error).not.toBeNull();
  });
});

describe("job status rules in the database", () => {
  it("new jobs start as enquiries", async () => {
    const { owner, shopId } = await makeShop();
    const job = await makeJob(owner.client, shopId, await makeCustomer(owner.client, shopId));
    expect(job.status).toBe("enquiry");
  });

  it("a job can't move to Approved without an approved proof", async () => {
    const { owner, shopId } = await makeShop();
    const job = await makeJob(owner.client, shopId, await makeCustomer(owner.client, shopId));
    await owner.client.from("jobs").update({ status: "proofing" }).eq("id", job.id).throwOnError();
    const r = await owner.client.from("jobs").update({ status: "approved" }).eq("id", job.id);
    expect(r.error?.message).toMatch(/approved proof/i);
  });

  it("refuses big jumps on the board", async () => {
    const { owner, shopId } = await makeShop();
    const job = await makeJob(owner.client, shopId, await makeCustomer(owner.client, shopId));
    const r = await owner.client.from("jobs").update({ status: "invoiced" }).eq("id", job.id);
    expect(r.error?.message).toMatch(/can't move/i);
  });
});

describe("deposits", () => {
  it("owner and office can record a deposit; designers and installers can't", async () => {
    const { owner, shopId } = await makeShop();
    const installer = await addMember(shopId, "installer", "installer");
    const designer = await addMember(shopId, "designer", "designer");
    const office = await addMember(shopId, "office", "office");
    const job = await makeJob(owner.client, shopId, await makeCustomer(owner.client, shopId), { assigned_to: installer.id });
    const paid = { deposit_paid_at: new Date().toISOString(), deposit_paid_amount: 61729 };

    for (const c of [installer.client, designer.client]) {
      const r = await c.from("jobs").update(paid).eq("id", job.id);
      expect(r.error?.message).toMatch(/owner or office/i);
    }
    // They can still edit the job itself.
    await installer.client.from("jobs").update({ notes: "Ladder needed" }).eq("id", job.id).throwOnError();

    await office.client.from("jobs").update(paid).eq("id", job.id).throwOnError();
    const { data } = await admin.from("jobs").select("deposit_paid_amount").eq("id", job.id).single();
    expect(data?.deposit_paid_amount).toBe(61729);
    const r = await owner.client.from("jobs").update({ deposit_paid_amount: -1 }).eq("id", job.id);
    expect(r.error).not.toBeNull();
  });
});
