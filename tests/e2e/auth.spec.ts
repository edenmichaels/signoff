import { expect, test } from "@playwright/test";

test("a logged-out visitor is sent to the login page", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login(\?next=%2Fjobs)?$/);
  await expect(page.getByRole("heading", { name: "Sign in to SignOff" })).toBeVisible();
});

test("a logged-out visitor can't open a private page", async ({ page }) => {
  await page.goto("/jobs");
  await expect(page).toHaveURL(/\/login\?next=%2Fjobs$/);
});

test("the login form has a labelled email field and a big enough button", async ({ page }) => {
  await page.goto("/login");
  const email = page.getByLabel("Email address");
  await expect(email).toBeVisible();
  const button = page.getByRole("button", { name: "Email me a sign-in link" });
  const box = await button.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
});

test("an invalid email shows a clear message", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email address").fill("not-an-email");
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Enter a valid email address." })).toBeVisible();
});
