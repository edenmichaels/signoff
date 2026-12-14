import { devices, expect, test, type Browser, type Page } from "@playwright/test";
import { hashToken } from "@/lib/approval/token";
import { admin, createShopThroughUi, signInNewUser } from "./helpers";

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="300" viewBox="0 0 1200 300">
<rect width="1200" height="300" fill="#1c1917"/><text x="600" y="190" font-size="140" text-anchor="middle" fill="#fff" font-family="sans-serif">BEAN THERE</text></svg>`;

async function phone(browser: Browser): Promise<Page> {
  const { defaultBrowserType: _ignored, ...iphone } = devices["iPhone 13"];
  void _ignored;
  const context = await browser.newContext(iphone);
  return context.newPage();
}

async function makeLink(page: Page): Promise<string> {
  await page.getByRole("button", { name: /Make the customer link|Make a new link/ }).click();
  const link = page.getByRole("textbox", { name: "Customer link" });
  await expect(link).toBeVisible({ timeout: 30_000 });
  return link.inputValue();
}

test("customer asks for changes on Rev A, then approves Rev B on a phone in 3 taps; Rev B is locked", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await signInNewUser(page, "office");
  await createShopThroughUi(page, "Demo Signs");
  await page.goto("/customers/new");
  await page.getByLabel("Customer or business name").fill("Bean There Cafe");
  await page.getByRole("button", { name: "Save customer", exact: true }).click();
  await page.getByRole("link", { name: "New job for this customer" }).click();
  await page.getByLabel("Job title").fill("Shopfront fascia");
  await page.getByRole("button", { name: "Create job", exact: true }).click();
  await page.waitForURL(/\/jobs\/[0-9a-f-]{36}$/);
  const jobUrl = page.url();

  // Rev A
  await page.getByRole("button", { name: "Start a proof", exact: true }).click();
  await page.locator("#artwork-file").setInputFiles({ name: "fascia.svg", mimeType: "image/svg+xml", buffer: Buffer.from(SVG) });
  await expect(page.getByText("fascia.svg")).toBeVisible({ timeout: 20_000 });
  await page.getByLabel(/^Width \(mm\)/).fill("2400");
  await page.getByRole("button", { name: "Save size", exact: true }).click();
  await expect(page.getByRole("heading", { name: "5. Send to the customer" })).toBeVisible();
  const linkA = await makeLink(page);
  expect(linkA).toMatch(/\/a\/[A-Za-z0-9_-]{43}$/);
  // Sent proofs can't be edited
  await page.reload();
  await expect(page.getByText("Sent to customer").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Replace artwork", exact: true })).toHaveCount(0);

  // Customer (not signed in, on a phone) asks for changes with a pin
  const cust = await phone(browser);
  await cust.goto(linkA);
  await expect(cust.getByRole("heading", { name: "Shopfront fascia" })).toBeVisible();
  await cust.getByRole("button", { name: /ask for changes/ }).click();
  await cust.getByTestId("proof-image").click({ position: { x: 40, y: 20 } });
  await cust.getByLabel("Pin 1").fill("Make the logo bigger");
  await cust.getByRole("button", { name: "Send changes", exact: true }).click();
  await expect(cust.getByText("your changes have been sent")).toBeVisible();

  // Shop sees it and starts Rev B
  await page.goto(jobUrl);
  await expect(page.getByText("Changes asked for: Rev A")).toBeVisible();
  await expect(page.getByText("Make the logo bigger", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: /Rev A/ }).click();
  await page.getByRole("button", { name: "Start next revision", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Proof Rev B" })).toBeVisible();
  const linkB = await makeLink(page);

  // Old link no longer works
  await cust.goto(linkA);
  await expect(cust.getByRole("heading", { name: /Link turned off/ })).toBeVisible();

  // Approve Rev B: name, tick, approve = 3 taps
  await cust.goto(linkB);
  await expect(cust.getByText("Rev A: Make the logo bigger")).toBeVisible();
  await cust.getByLabel("Your full name").fill("Sam Lee"); // tap 1 (plus typing)
  await cust.getByRole("checkbox").check(); // tap 2
  await cust.getByRole("button", { name: "Approve Rev B", exact: true }).click(); // tap 3
  await expect(cust.getByText(/Approved by Sam Lee/)).toBeVisible();

  // Shop side: Rev B approved and locked, job moved to Approved
  await page.goto(jobUrl);
  await expect(page.getByText("✓ Approved: Rev B by Sam Lee")).toBeVisible();
  const jobId = jobUrl.split("/").pop()!;
  expect((await admin.from("jobs").select("status").eq("id", jobId).single()).data?.status).toBe("approved");
  await page.getByRole("link", { name: /Rev B/ }).click();
  await expect(page.getByText(/approved and is locked/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Save size", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Replace artwork", exact: true })).toHaveCount(0);

  // An expired link says so
  const token = linkB.split("/a/")[1];
  await admin.from("approval_links").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("token_hash", hashToken(token));
  await cust.goto(linkB);
  await expect(cust.getByRole("heading", { name: "Link expired" })).toBeVisible();
});

test("a wrong link shows an error and needs no login", async ({ browser }) => {
  const cust = await phone(browser);
  await cust.goto("/a/not-a-real-link");
  await expect(cust.getByRole("heading", { name: "Link not found" })).toBeVisible();
  await cust.goto(`/a/${"x".repeat(43)}`);
  await expect(cust.getByRole("heading", { name: "Link not found" })).toBeVisible();
});
