import { devices, expect, test, type Browser, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { admin, createShopThroughUi, signInNewUser } from "./helpers";

async function phone(browser: Browser): Promise<Page> {
  const { defaultBrowserType: _ignored, ...iphone } = devices["iPhone 13"];
  void _ignored;
  return (await browser.newContext(iphone)).newPage();
}

test("office sends a quote; the customer must give a reason to decline, then accepts on a phone; the job moves to Proofing", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const shopName = `Quote Signs ${randomUUID().slice(0, 6)}`;
  await signInNewUser(page, "office");
  await createShopThroughUi(page, shopName);
  // $90/h labour, 10% GST
  await admin.from("shops").update({ labour_rate_minor: 9000, tax_rate: 10, deposit_percent: 50 }).eq("name", shopName);

  await expect(page.getByText("No jobs yet.")).toBeVisible();
  await page.getByRole("link", { name: "Customers" }).click();
  await page.getByRole("link", { name: "New customer" }).click();
  await page.getByLabel("Customer or business name").fill("Bean There Cafe");
  await page.getByRole("button", { name: "Save customer" }).click();
  await expect(page.getByRole("heading", { name: "Bean There Cafe" })).toBeVisible();
  await page.getByRole("link", { name: "New job for this customer" }).click();
  await page.waitForURL(/\/jobs\/new/);
  await page.getByLabel("Job title").fill("Shopfront fascia");
  await page.getByRole("button", { name: "Create job" }).click();
  await page.waitForURL(/\/jobs\/[0-9a-f-]{36}$/);
  const jobId = page.url().split("/").pop()!;

  // One line: 2 hours labour, customer's own material. 2 h × $90 = $180 + $18 GST = $198.00
  await page.getByRole("button", { name: "Add a quote line" }).click();
  await page.getByRole("textbox", { name: "Sign type" }).fill("Fascia install");
  await page.getByRole("textbox", { name: /^Width/ }).fill("2400");
  await page.getByRole("textbox", { name: /^Height/ }).fill("600");
  await page.getByRole("textbox", { name: "Material name" }).fill("Customer supplied");
  await page.getByRole("textbox", { name: /^Labour for this line/ }).fill("2");
  await page.getByRole("button", { name: /Add line|Save line/ }).click();
  await expect(page.getByLabel("Quote total")).toContainText("$198.00");

  await page.getByRole("button", { name: "Make the customer link" }).click();
  const linkBox = page.getByLabel("Customer quote link");
  await expect(linkBox).toBeVisible({ timeout: 30_000 });
  const link = await linkBox.inputValue();
  expect(link).toMatch(/\/q\/[A-Za-z0-9_-]{43}$/);
  await expect(page.getByRole("button", { name: "Add a quote line" })).toHaveCount(0);
  expect((await admin.from("jobs").select("status").eq("id", jobId).single()).data?.status).toBe("quoted");

  // Customer on a phone, not signed in
  const cust = await phone(browser);
  await cust.goto(link);
  await expect(cust.getByRole("heading", { name: /^Quote / })).toBeVisible();
  await expect(cust.getByText("$198.00").first()).toBeVisible();
  await expect(cust.getByText("Deposit of $99.00 (50%) due before work starts")).toBeVisible();
  // Declining needs a reason
  await cust.getByRole("button", { name: "Not going ahead? Decline it" }).click();
  await cust.getByLabel(/Your full name/).fill("Sam Lee");
  await cust.getByRole("button", { name: "Decline the quote" }).click();
  await expect(cust.getByText("Tell the sign shop why, so they can help.")).toBeVisible();
  // Changes their mind and accepts: name, tick, accept
  await cust.getByRole("button", { name: "Back to accepting" }).click();
  await cust.getByRole("checkbox").check();
  await cust.getByRole("button", { name: "Accept the quote" }).click();
  await expect(cust.getByText("Quote accepted. Thank you!")).toBeVisible();

  // The office sees it; the job moved on
  await page.reload();
  await expect(page.getByText(/Accepted by\s*Sam Lee/)).toBeVisible();
  expect((await admin.from("jobs").select("status").eq("id", jobId).single()).data?.status).toBe("proofing");

  // Changing the quote turns the link off
  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "Change the quote" }).click();
  await expect(page.getByRole("button", { name: "Add a quote line" })).toBeVisible();
  await cust.goto(link);
  await expect(cust.getByRole("heading", { name: "Quote changed" })).toBeVisible();
});
