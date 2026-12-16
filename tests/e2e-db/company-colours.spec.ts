import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { createShopThroughUi, signInNewUser } from "./helpers";

const accent = () => getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim();

test("the owner sets company colours in Settings and the whole app uses them", async ({ page }) => {
  await signInNewUser(page, "owner");
  await createShopThroughUi(page, `Navy Signs ${randomUUID().slice(0, 6)}`);
  expect(await page.evaluate(accent)).toBe("#c2410c");

  await page.goto("/settings");
  await page.getByRole("textbox", { name: "Main colour", exact: true }).fill("navy");
  await page.getByRole("button", { name: "Save colours" }).click();
  await expect(page.getByText(/Main colour: use a colour code/)).toBeVisible();

  await page.getByRole("textbox", { name: "Main colour", exact: true }).fill("#14213D");
  await page.getByRole("textbox", { name: "Highlight colour", exact: true }).fill("#ffd166");
  await page.getByRole("button", { name: "Save colours" }).click();
  await expect(page.getByText("Colours saved. Everyone in your shop sees them now.")).toBeVisible();

  await page.goto("/jobs");
  expect(await page.evaluate(accent)).toBe("#14213d");

  // A pale colour gets a warning and a darker shade, so text stays readable.
  await page.goto("/settings");
  await page.getByRole("textbox", { name: "Main colour", exact: true }).fill("#fff59d");
  await expect(page.getByText(/use a darker shade of it/)).toBeVisible();

  await page.getByRole("button", { name: "Use SignOff's orange" }).click();
  await page.getByRole("button", { name: "Save colours" }).click();
  await expect(page.getByText("Back to SignOff's orange and yellow.")).toBeVisible();
  await page.goto("/jobs");
  expect(await page.evaluate(accent)).toBe("#c2410c");
});
