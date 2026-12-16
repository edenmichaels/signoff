import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { createShopThroughUi, signInNewUser } from "./helpers";

test("an owner makes a demo shop full of jobs, switches between shops, then deletes the demo", async ({ page }) => {
  test.setTimeout(120_000);
  const realName = `Real Signs ${randomUUID().slice(0, 6)}`;
  await signInNewUser(page, "owner");
  await createShopThroughUi(page, realName);

  await page.goto("/settings");
  await page.getByRole("button", { name: "Make a demo shop" }).click();
  await expect(page).toHaveURL(/\/jobs/, { timeout: 60_000 });
  const menu = page.getByRole("button", { name: "Demo Signs Co (demo)", exact: true });
  await expect(menu).toBeVisible();
  await expect(page.getByText("Albion gym window wrap").first()).toBeVisible();
  await expect(page.getByText("Full wrap on courier van").first()).toBeVisible();

  await page.goto("/customers");
  await expect(page.getByText("Red Gum Café").first()).toBeVisible();
  await page.goto("/materials");
  await expect(page.getByText("Cast cut vinyl gloss white 1220 mm").first()).toBeVisible();

  // Back to the real shop from the menu: its board is empty.
  await menu.click();
  await page.getByRole("button", { name: `Open ${realName}` }).click();
  await expect(page.getByRole("button", { name: realName, exact: true })).toBeVisible();
  await expect(page.getByText("Albion gym window wrap")).toHaveCount(0);

  // Settings in the real shop points to the demo instead of making a second one.
  await page.goto("/settings");
  await expect(page.getByText("You have a demo shop.")).toBeVisible();

  // Into the demo again and delete it.
  await page.getByRole("button", { name: realName, exact: true }).click();
  await page.getByRole("button", { name: "Open Demo Signs Co (demo)" }).click();
  await expect(menu).toBeVisible();
  await page.goto("/settings");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete this demo shop" }).click();
  await expect(page.getByRole("button", { name: realName, exact: true })).toBeVisible({ timeout: 30_000 });
  await page.goto("/settings");
  await expect(page.getByRole("button", { name: "Make a demo shop" })).toBeVisible();
});
