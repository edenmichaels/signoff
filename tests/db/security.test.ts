import { describe, expect, it } from "vitest";
import { addMember, anonClient, makeCustomer, makeJob, makeShop, makeUser } from "./helpers";

describe("shops keep their data to themselves", () => {
  it("a user from another shop can't see my shop's jobs or customers", async () => {
    const mine = await makeShop("My Signs");
    const theirs = await makeShop("Other Signs");
    const customerId = await makeCustomer(mine.owner.client, mine.shopId);
    await makeJob(mine.owner.client, mine.shopId, customerId);

    const jobs = await theirs.owner.client.from("jobs").select("id").eq("shop_id", mine.shopId);
    expect(jobs.error).toBeNull();
    expect(jobs.data).toEqual([]);

    const customers = await theirs.owner.client.from("customers").select("id");
    expect(customers.data?.map((c) => c.id)).not.toContain(customerId);

    const shops = await theirs.owner.client.from("shops").select("id");
    expect(shops.data?.map((s) => s.id)).toEqual([theirs.shopId]);
  });

  it("a user from another shop can't add or change rows in my shop", async () => {
    const mine = await makeShop();
    const theirs = await makeShop();
    const insert = await theirs.owner.client
      .from("customers")
      .insert({ shop_id: mine.shopId, name: "Sneaky" });
    expect(insert.error).not.toBeNull();

    const customerId = await makeCustomer(mine.owner.client, mine.shopId);
    await theirs.owner.client.from("customers").update({ name: "Changed" }).eq("id", customerId);
    const after = await mine.owner.client.from("customers").select("name").eq("id", customerId).single();
    expect(after.data?.name).toBe("Acme Cafe");
  });

  it("a logged-out visitor can't see any job, customer or shop", async () => {
    const mine = await makeShop();
    const customerId = await makeCustomer(mine.owner.client, mine.shopId);
    await makeJob(mine.owner.client, mine.shopId, customerId);
    const anon = anonClient();
    for (const table of ["jobs", "customers", "sites", "shops", "shop_members"]) {
      const r = await anon.from(table).select("id");
      expect(r.data ?? [], table).toEqual([]);
    }
  });

  it("a signed-in user with no shop sees nothing", async () => {
    const mine = await makeShop();
    const customerId = await makeCustomer(mine.owner.client, mine.shopId);
    await makeJob(mine.owner.client, mine.shopId, customerId);
    const stranger = await makeUser("stranger");
    const r = await stranger.client.from("jobs").select("id");
    expect(r.data).toEqual([]);
  });

  it("a job can't point at another shop's customer", async () => {
    const mine = await makeShop();
    const theirs = await makeShop();
    const theirCustomer = await makeCustomer(theirs.owner.client, theirs.shopId);
    const r = await mine.owner.client
      .from("jobs")
      .insert({ shop_id: mine.shopId, customer_id: theirCustomer, title: "x" });
    expect(r.error).not.toBeNull();
  });
});

describe("roles", () => {
  it("an installer only sees jobs assigned to them", async () => {
    const { owner, shopId } = await makeShop();
    const installer = await addMember(shopId, "installer", "installer");
    const customerId = await makeCustomer(owner.client, shopId);
    const mineJob = await makeJob(owner.client, shopId, customerId, { assigned_to: installer.id });
    await makeJob(owner.client, shopId, customerId);

    const r = await installer.client.from("jobs").select("id");
    expect(r.data?.map((j) => j.id)).toEqual([mineJob.id]);
  });

  it("only the owner can change shop settings", async () => {
    const { owner, shopId } = await makeShop("Original");
    const office = await addMember(shopId, "office", "office");
    await office.client.from("shops").update({ name: "Hacked" }).eq("id", shopId);
    let shop = await owner.client.from("shops").select("name").eq("id", shopId).single();
    expect(shop.data?.name).toBe("Original");

    await owner.client.from("shops").update({ name: "Renamed" }).eq("id", shopId);
    shop = await owner.client.from("shops").select("name").eq("id", shopId).single();
    expect(shop.data?.name).toBe("Renamed");
  });

  it("only the owner can set company colours, and only real colour codes are stored", async () => {
    const { owner, shopId } = await makeShop("Colours");
    const office = await addMember(shopId, "office", "office");
    await office.client.from("shops").update({ brand_color: "#000000" }).eq("id", shopId);
    let shop = await owner.client.from("shops").select("brand_color, highlight_color").eq("id", shopId).single();
    expect(shop.data).toEqual({ brand_color: null, highlight_color: null });

    const bad = await owner.client.from("shops").update({ brand_color: "red;}</style>" }).eq("id", shopId);
    expect(bad.error).not.toBeNull();

    await owner.client.from("shops").update({ brand_color: "#14213d", highlight_color: "#ffd166" }).eq("id", shopId);
    shop = await owner.client.from("shops").select("brand_color, highlight_color").eq("id", shopId).single();
    expect(shop.data).toEqual({ brand_color: "#14213d", highlight_color: "#ffd166" });
  });

  it("only the owner can add members or change roles", async () => {
    const { owner, shopId } = await makeShop();
    const office = await addMember(shopId, "office", "office");
    const outsider = await makeUser("outsider");
    const r = await office.client
      .from("shop_members")
      .insert({ shop_id: shopId, user_id: outsider.id, role: "owner" });
    expect(r.error).not.toBeNull();

    const promote = await office.client
      .from("shop_members")
      .update({ role: "owner" })
      .eq("user_id", office.id)
      .select("role");
    expect(promote.data ?? []).toEqual([]);

    const ok = await owner.client
      .from("shop_members")
      .update({ role: "designer" })
      .eq("user_id", office.id)
      .select("role")
      .single();
    expect(ok.data?.role).toBe("designer");
  });

  it("a designer can't add customers, office can", async () => {
    const { shopId } = await makeShop();
    const designer = await addMember(shopId, "designer", "designer");
    const office = await addMember(shopId, "office", "office");
    const d = await designer.client.from("customers").insert({ shop_id: shopId, name: "No" });
    expect(d.error).not.toBeNull();
    const o = await office.client.from("customers").insert({ shop_id: shopId, name: "Yes" });
    expect(o.error).toBeNull();
  });

  it("the shop's last owner can't be removed or demoted", async () => {
    const { owner } = await makeShop();
    const r = await owner.client
      .from("shop_members")
      .update({ role: "office" })
      .eq("user_id", owner.id);
    expect(r.error?.message).toMatch(/last owner/i);
  });
});

describe("invites", () => {
  it("someone invited by email joins the shop with that role when they sign in", async () => {
    const { owner, shopId } = await makeShop();
    const invitee = await makeUser("newbie");
    const inv = await owner.client
      .from("shop_invites")
      .insert({ shop_id: shopId, email: invitee.email, role: "designer" });
    expect(inv.error).toBeNull();

    const accepted = await invitee.client.rpc("accept_my_invites");
    expect(accepted.error).toBeNull();
    const member = await invitee.client
      .from("shop_members")
      .select("role")
      .eq("shop_id", shopId)
      .eq("user_id", invitee.id)
      .single();
    expect(member.data?.role).toBe("designer");
  });

  it("an invite for someone else can't be used", async () => {
    const { owner, shopId } = await makeShop();
    const other = await makeUser("other");
    await owner.client.from("shop_invites").insert({ shop_id: shopId, email: "someone@else.test", role: "owner" });
    await other.client.rpc("accept_my_invites");
    const r = await other.client.from("shop_members").select("id").eq("shop_id", shopId);
    expect(r.data).toEqual([]);
  });
});
