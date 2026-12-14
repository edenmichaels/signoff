import { devices, expect, test, type Browser, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { admin, createShopThroughUi, signInNewUser } from "./helpers";

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="300" viewBox="0 0 1200 300">
<rect width="1200" height="300" fill="#1c1917"/><text x="600" y="190" font-size="140" text-anchor="middle" fill="#fff" font-family="sans-serif">BEAN THERE</text></svg>`;
// A 1×1 white PNG, standing in for the installer's After photo.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4//8/AAX+Av4N70a4AAAAAElFTkSuQmCC", "base64");

async function phone(browser: Browser): Promise<Page> {
  const { defaultBrowserType: _ignored, ...iphone } = devices["iPhone 13"];
  void _ignored;
  return (await browser.newContext(iphone)).newPage();
}

const jobStatus = async (id: string) => (await admin.from("jobs").select("status").eq("id", id).single()).data?.status;

test("a job from enquiry to invoiced: quote accepted online, proof approved, install finished, invoiced", async ({ page, browser }) => {
  test.setTimeout(180_000);
  const shopName = `Start Finish ${randomUUID().slice(0, 6)}`;
  await signInNewUser(page, "owner");
  await createShopThroughUi(page, shopName);
  await admin.from("shops").update({ labour_rate_minor: 9000, tax_rate: 10 }).eq("name", shopName);
  await expect(page.getByText("No jobs yet.")).toBeVisible();

  // Enquiry
  await page.goto("/customers/new");
  await page.getByLabel("Customer or business name").fill("Bean There Cafe");
  await page.getByRole("button", { name: "Save customer" }).click();
  await expect(page.getByRole("heading", { name: "Bean There Cafe" })).toBeVisible();
  await page.getByRole("link", { name: "New job for this customer" }).click();
  await page.waitForURL(/\/jobs\/new/);
  await page.getByLabel("Job title").fill("Shopfront fascia");
  await page.getByRole("button", { name: "Create job" }).click();
  await page.waitForURL(/\/jobs\/[0-9a-f-]{36}$/);
  const jobUrl = page.url();
  const jobId = jobUrl.split("/").pop()!;
  expect(await jobStatus(jobId)).toBe("enquiry");

  // Quote: 2 h × $90 = $180 + $18 GST = $198.00, sent and accepted online
  await page.getByRole("button", { name: "Add a quote line" }).click();
  await page.getByRole("textbox", { name: "Sign type" }).fill("Fascia");
  await page.getByRole("textbox", { name: /^Width/ }).fill("2400");
  await page.getByRole("textbox", { name: /^Height/ }).fill("600");
  await page.getByRole("textbox", { name: "Material name" }).fill("Customer supplied");
  await page.getByRole("textbox", { name: /^Labour for this line/ }).fill("2");
  await page.getByRole("button", { name: "Add line" }).click();
  await expect(page.getByLabel("Quote total")).toContainText("$198.00");
  await page.getByRole("button", { name: "Make the customer link" }).click();
  const quoteLink = await page.getByLabel("Customer quote link").inputValue();
  const cust = await phone(browser);
  await cust.goto(quoteLink);
  await cust.getByLabel(/Your full name/).fill("Sam Lee");
  await cust.getByRole("checkbox").check();
  await cust.getByRole("button", { name: "Accept the quote" }).click();
  await expect(cust.getByText("Quote accepted. Thank you!")).toBeVisible();
  expect(await jobStatus(jobId)).toBe("proofing");

  // Proof approved online
  await page.goto(jobUrl);
  await page.getByRole("button", { name: "Start a proof", exact: true }).click();
  await page.locator("#artwork-file").setInputFiles({ name: "fascia.svg", mimeType: "image/svg+xml", buffer: Buffer.from(SVG) });
  await expect(page.getByText("fascia.svg")).toBeVisible({ timeout: 20_000 });
  await page.getByLabel(/^Width \(mm\)/).fill("2400");
  await page.getByRole("button", { name: "Save size" }).click();
  await page.getByRole("button", { name: "Make the customer link" }).click();
  const proofLink = page.getByRole("textbox", { name: "Customer link" });
  await expect(proofLink).toBeVisible({ timeout: 30_000 });
  await cust.goto(await proofLink.inputValue());
  await cust.getByLabel("Your full name").fill("Sam Lee");
  await cust.getByRole("checkbox").check();
  await cust.getByRole("button", { name: "Approve Rev A" }).click();
  await expect(cust.getByText(/Approved by Sam Lee/)).toBeVisible();

  // Approving the proof moves the job to Approved; the office starts production on the board
  expect(await jobStatus(jobId)).toBe("approved");
  await page.getByRole("link", { name: "Jobs", exact: true }).click();
  const card = page.getByRole("article", { name: /Shopfront fascia/ });
  await card.getByRole("button", { name: /^Move .* to…$/ }).click();
  await card.getByRole("button", { name: "In production", exact: true }).click();
  await expect(page.getByRole("region", { name: /^In production/ }).getByRole("article")).toHaveCount(1);
  await expect.poll(() => jobStatus(jobId)).toBe("in_production");

  // Install: Finish needs every tick and an After photo
  await page.goto(jobUrl);
  const checklist = page.getByRole("region", { name: "Install checklist" });
  await expect(checklist.getByRole("button", { name: "Finish install" })).toBeDisabled();
  const boxes = checklist.getByRole("checkbox");
  const count = await boxes.count();
  expect(count).toBe(6);
  for (let i = 0; i < count; i++) {
    await boxes.nth(i).check();
    await expect(boxes.nth(i)).toBeChecked();
  }
  await expect(checklist.getByText("Take at least one After photo.")).toBeVisible();
  await page.getByRole("radio", { name: "After" }).check();
  await page.locator("#job-photo-camera").setInputFiles({ name: "after.png", mimeType: "image/png", buffer: PNG });
  await expect(checklist.getByText("Take at least one After photo.")).toHaveCount(0, { timeout: 20_000 });
  await checklist.getByRole("button", { name: "Finish install" }).click();
  await expect(checklist.getByText(/Install finished/)).toBeVisible();
  expect(await jobStatus(jobId)).toBe("installed");

  // Invoice from the dashboard
  await page.goto("/dashboard");
  const invoices = page.getByRole("region", { name: "Ready to invoice" });
  await expect(invoices.getByText("Shopfront fascia")).toBeVisible();
  await expect(invoices.getByText("$198.00")).toBeVisible();
  await expect(invoices.getByText(/as accepted/)).toBeVisible();
  await invoices.getByRole("button", { name: /^Mark .* invoiced$/ }).click();
  await expect(invoices.getByText("Nothing to invoice.", { exact: false })).toBeVisible();
  expect(await jobStatus(jobId)).toBe("invoiced");
});
