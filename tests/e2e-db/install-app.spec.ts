import { devices, expect, test } from "@playwright/test";
import { createShopThroughUi, signInNewUser } from "./helpers";

test("the app manifest and icons load without signing in", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.status()).toBe(200);
  const manifest = await res.json();
  expect(manifest).toMatchObject({ name: "SignOff", display: "standalone", start_url: "/jobs" });
  for (const icon of manifest.icons) expect((await request.get(icon.src)).status()).toBe(200);
});

test("an iPhone gets Add to Home Screen steps on the jobs page and in Help", async ({ browser }) => {
  const { defaultBrowserType: _ignored, ...iphone } = devices["iPhone 13"];
  void _ignored;
  const page = await (await browser.newContext(iphone)).newPage();
  await signInNewUser(page, "phone");
  await createShopThroughUi(page, "Phone Signs");
  const card = page.getByRole("region", { name: "Install SignOff" });
  await expect(card).toContainText("Add to Home Screen");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
  await page.screenshot({ path: "test-results/install-card-iphone.png" });

  // Hidden with × stays hidden
  await card.getByRole("button", { name: "Hide this" }).click();
  await page.reload();
  await expect(page.getByRole("heading", { name: "My jobs" }).or(page.getByRole("heading", { name: "Jobs" }))).toBeVisible();
  await expect(page.getByRole("region", { name: "Install SignOff" })).toHaveCount(0);

  await page.goto("/help");
  await expect(page.getByRole("region", { name: "SignOff on your phone" })).toContainText("Add to Home Screen");
});
