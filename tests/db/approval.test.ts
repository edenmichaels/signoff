import { describe, expect, it } from "vitest";
import { createApprovalToken } from "@/lib/approval/token";
import { addMember, admin, anonClient, makeCustomer, makeJob, makeShop } from "./helpers";

type Client = Awaited<ReturnType<typeof makeShop>>["owner"]["client"];

async function shopWithJob() {
  const shop = await makeShop();
  const customerId = await makeCustomer(shop.owner.client, shop.shopId);
  const job = await makeJob(shop.owner.client, shop.shopId, customerId);
  return { ...shop, job };
}

async function draftProof(client: Client, shopId: string, jobId: string) {
  const { data, error } = await client
    .from("proofs")
    .insert({
      shop_id: shopId,
      job_id: jobId,
      artwork_path: `${shopId}/${jobId}/art.png`,
      artwork_kind: "png",
      artwork_width_mm: 2400,
      artwork_height_mm: 600,
    })
    .select("id, revision")
    .single();
  if (error) throw error;
  return data;
}

/** Sends a proof the way the app does: a new random token, only its hash goes to the database. */
async function send(client: Client, proofId: string, email: string | null = null) {
  const { token, hash } = createApprovalToken();
  const { data, error } = await client.rpc("send_proof", { p_proof: proofId, p_token_hash: hash, p_email: email ?? undefined });
  return { token, hash, linkId: data as string | null, error };
}

const visitor = { p_ip: "203.0.113.5", p_user_agent: "Mozilla/5.0 (iPhone)" };

async function approve(hash: string, name = "Sam Lee") {
  return admin.rpc("approve_proof", { p_token_hash: hash, p_name: name, ...visitor });
}

async function proofRow(id: string) {
  const { data } = await admin.from("proofs").select("status, locked").eq("id", id).single();
  return data!;
}

describe("sending a proof", () => {
  it("makes a link that expires after the shop's number of days and marks the proof sent", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await draftProof(owner.client, shopId, job.id);
    const { hash, linkId, error } = await send(owner.client, a.id, "sam@example.test");
    expect(error).toBeNull();
    const { data: link } = await admin.from("approval_links").select("*").eq("id", linkId!).single();
    expect(link!.token_hash).toBe(hash);
    expect(link!.emailed_to).toBe("sam@example.test");
    const days = (new Date(link!.expires_at).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(13.9);
    expect(days).toBeLessThan(14.1);
    expect((await proofRow(a.id)).status).toBe("sent");
    const { data: j } = await admin.from("jobs").select("status").eq("id", job.id).single();
    expect(j!.status).toBe("proofing");
  });

  it("another shop can't send my proof or see its links", async () => {
    const mine = await shopWithJob();
    const theirs = await makeShop("Rival Signs");
    const a = await draftProof(mine.owner.client, mine.shopId, mine.job.id);
    const { error } = await send(theirs.owner.client, a.id);
    expect(error).not.toBeNull();
    await send(mine.owner.client, a.id);
    const { data } = await theirs.owner.client.from("approval_links").select("id").eq("proof_id", a.id);
    expect(data).toEqual([]);
  });

  it("installers can't send proofs", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const installer = await addMember(shopId, "installer", "installer");
    const a = await draftProof(owner.client, shopId, job.id);
    expect((await send(installer.client, a.id)).error).not.toBeNull();
  });

  it("a sent proof can't be edited; changes mean a new revision", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await draftProof(owner.client, shopId, job.id);
    await send(owner.client, a.id);
    const { error } = await owner.client.from("proofs").update({ artwork_width_mm: 1000 }).eq("id", a.id);
    expect(error?.message).toMatch(/sent to the customer/i);
    const item = await owner.client
      .from("sign_items")
      .insert({ shop_id: shopId, proof_id: a.id, name: "Extra", width_mm: 10, height_mm: 10 });
    expect(item.error).not.toBeNull();
  });
});

describe("sending without a real size", () => {
  async function sizelessProof(jobType: "sign" | "vehicle") {
    const { owner, shopId, job } = await shopWithJob();
    await admin.from("jobs").update({ job_type: jobType }).eq("id", job.id);
    const a = await draftProof(owner.client, shopId, job.id);
    await admin.from("proofs").update({ artwork_width_mm: null, artwork_height_mm: null }).eq("id", a.id);
    return send(owner.client, a.id);
  }

  it("is refused for a sign proof", async () => {
    const { error } = await sizelessProof("sign");
    expect(error?.message).toMatch(/its size before sending/);
  });

  it("is allowed for a car / vehicle proof", async () => {
    const { error, linkId } = await sizelessProof("vehicle");
    expect(error).toBeNull();
    expect(linkId).not.toBeNull();
  });
});

describe("the customer's link", () => {
  it("can only be used by the app's server, not by anyone with the public key", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await draftProof(owner.client, shopId, job.id);
    const { hash } = await send(owner.client, a.id);
    const anon = await anonClient().rpc("approval_page", { p_token_hash: hash });
    expect(anon.error).not.toBeNull();
    const signedIn = await owner.client.rpc("approve_proof", { p_token_hash: hash, p_name: "Me", ...visitor });
    expect(signedIn.error).not.toBeNull();
  });

  it("shows the proof for a good link and nothing for a wrong one", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await draftProof(owner.client, shopId, job.id);
    const { hash } = await send(owner.client, a.id);
    const good = await admin.rpc("approval_page", { p_token_hash: hash });
    expect(good.error).toBeNull();
    const page = good.data as { state: string; proof: { revision: string }; job: { job_number: string } };
    expect(page.state).toBe("active");
    expect(page.proof.revision).toBe("A");
    expect(page.job.job_number).toBe(job.job_number);
    const bad = await admin.rpc("approval_page", { p_token_hash: createApprovalToken().hash });
    expect((bad.data as { state: string }).state).toBe("not_found");
  });

  it("expired and revoked links say so and can't approve", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await draftProof(owner.client, shopId, job.id);
    const first = await send(owner.client, a.id);
    await admin.from("approval_links").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("id", first.linkId!);
    expect(((await admin.rpc("approval_page", { p_token_hash: first.hash })).data as { state: string }).state).toBe("expired");
    expect((await approve(first.hash)).error?.message).toMatch(/expired/i);

    const second = await send(owner.client, a.id);
    const revoke = await owner.client.rpc("revoke_approval_link", { p_link: second.linkId! });
    expect(revoke.error).toBeNull();
    expect(((await admin.rpc("approval_page", { p_token_hash: second.hash })).data as { state: string }).state).toBe("revoked");
    expect((await approve(second.hash)).error?.message).toMatch(/turned off/i);
    expect((await proofRow(a.id)).status).toBe("sent");
  });

  it("records each view", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await draftProof(owner.client, shopId, job.id);
    const { hash } = await send(owner.client, a.id);
    expect((await admin.rpc("record_proof_view", { p_token_hash: hash, ...visitor })).error).toBeNull();
    const { data } = await owner.client.from("approval_events").select("action, ip").eq("proof_id", a.id);
    expect(data).toEqual([{ action: "viewed", ip: "203.0.113.5" }]);
  });
});

describe("approving", () => {
  it("saves the name, time and IP, locks the revision and moves the job to Approved", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await draftProof(owner.client, shopId, job.id);
    const { hash } = await send(owner.client, a.id);
    const before = Date.now();
    const { error } = await approve(hash, "Sam Lee");
    expect(error).toBeNull();
    expect(await proofRow(a.id)).toEqual({ status: "approved", locked: true });
    const { data: ev } = await owner.client
      .from("approval_events")
      .select("action, customer_name, ip, user_agent, created_at")
      .eq("proof_id", a.id)
      .eq("action", "approved")
      .single();
    expect(ev).toMatchObject({ customer_name: "Sam Lee", ip: "203.0.113.5", user_agent: "Mozilla/5.0 (iPhone)" });
    expect(new Date(ev!.created_at).getTime()).toBeGreaterThanOrEqual(before - 5000);
    const { data: j } = await admin.from("jobs").select("status").eq("id", job.id).single();
    expect(j!.status).toBe("approved");
    // and it can't be edited any more
    const edit = await owner.client.from("proofs").update({ artwork_width_mm: 1 }).eq("id", a.id);
    expect(edit.error?.message).toMatch(/approved and locked/i);
  });

  it("can't happen twice", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await draftProof(owner.client, shopId, job.id);
    const { hash } = await send(owner.client, a.id);
    await approve(hash);
    expect((await approve(hash)).error?.message).toMatch(/already approved/i);
  });

  it("needs a name", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await draftProof(owner.client, shopId, job.id);
    const { hash } = await send(owner.client, a.id);
    expect((await approve(hash, " ")).error).not.toBeNull();
  });

  it("Rev B approved: Rev A becomes superseded, and approving A is refused", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await draftProof(owner.client, shopId, job.id);
    const linkA = await send(owner.client, a.id);
    const b = await draftProof(owner.client, shopId, job.id);
    const linkB = await send(owner.client, b.id);
    // Sending B replaces A straight away
    expect((await proofRow(a.id)).status).toBe("superseded");
    expect((await approve(linkA.hash)).error?.message).toMatch(/newer revision|turned off/i);
    expect((await approve(linkB.hash)).error).toBeNull();
    expect(await proofRow(b.id)).toEqual({ status: "approved", locked: true });
    expect((await proofRow(a.id)).status).toBe("superseded");
  });

  it("an earlier approved revision is superseded when a later one is approved", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await draftProof(owner.client, shopId, job.id);
    await approve((await send(owner.client, a.id)).hash);
    const b = await draftProof(owner.client, shopId, job.id);
    const linkB = await send(owner.client, b.id);
    expect((await proofRow(a.id)).status).toBe("approved");
    await approve(linkB.hash);
    expect(await proofRow(a.id)).toEqual({ status: "superseded", locked: true });
    expect(await proofRow(b.id)).toEqual({ status: "approved", locked: true });
  });
});

describe("asking for changes", () => {
  it("needs a comment, saves pins, and stops that revision being approved", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await draftProof(owner.client, shopId, job.id);
    const { hash } = await send(owner.client, a.id);
    const empty = await admin.rpc("request_proof_changes", { p_token_hash: hash, p_name: undefined, p_comments: [], ...visitor });
    expect(empty.error).not.toBeNull();
    const ok = await admin.rpc("request_proof_changes", {
      p_token_hash: hash,
      p_name: "Sam",
      p_comments: [{ text: "Bigger logo", pin: { x: 0.25, y: 0.5 } }, { text: "New phone number", pin: null }],
      ...visitor,
    });
    expect(ok.error).toBeNull();
    expect((await proofRow(a.id)).status).toBe("changes_requested");
    const { data } = await owner.client
      .from("approval_events")
      .select("comment, pin_x, pin_y")
      .eq("proof_id", a.id)
      .eq("action", "changes_requested")
      .order("created_at");
    expect(data).toEqual([
      { comment: "Bigger logo", pin_x: 0.25, pin_y: 0.5 },
      { comment: "New phone number", pin_x: null, pin_y: null },
    ]);
    expect((await approve(hash)).error?.message).toMatch(/changes/i);
  });
});

describe("the approval history", () => {
  it("can never be changed or deleted, not even with the admin key", async () => {
    const { owner, shopId, job } = await shopWithJob();
    const a = await draftProof(owner.client, shopId, job.id);
    const { hash } = await send(owner.client, a.id);
    await approve(hash);
    const upd = await admin.from("approval_events").update({ customer_name: "Someone else" }).eq("proof_id", a.id).select();
    expect(upd.error).not.toBeNull();
    const del = await admin.from("approval_events").delete().eq("proof_id", a.id).select();
    expect(del.error).not.toBeNull();
    const ins = await owner.client
      .from("approval_events")
      .insert({ shop_id: shopId, proof_id: a.id, action: "approved", customer_name: "Fake" });
    expect(ins.error).not.toBeNull();
  });
});
