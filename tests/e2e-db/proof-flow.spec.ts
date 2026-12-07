import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { createShopThroughUi, signInNewUser } from "./helpers";

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="300" viewBox="0 0 1200 300">
<rect width="1200" height="300" fill="#C2410C"/><text x="600" y="190" font-size="140" text-anchor="middle" fill="#fff" font-family="sans-serif">BEAN THERE</text></svg>`;

const PT_PER_MM = 72 / 25.4;

test("make a proof: upload artwork, set the real size, add a material and export a to-scale PDF", async ({ page }) => {
  await signInNewUser(page, "proofer");
  await createShopThroughUi(page, "Demo Signs");

  // A job to proof
  await page.getByRole("link", { name: "Customers" }).click();
  await page.getByRole("link", { name: "New customer" }).click();
  await page.getByLabel("Customer or business name").fill("Bean There Cafe");
  await page.getByRole("button", { name: "Save customer" }).click();
  await page.getByRole("link", { name: "New job for this customer" }).click();
  await page.getByLabel("Job title").fill("Shopfront fascia");
  await page.getByRole("button", { name: "Create job" }).click();
  await expect(page.getByText("No proofs yet.")).toBeVisible();

  // Rev A
  await page.getByRole("button", { name: "Start a proof" }).click();
  await expect(page.getByRole("heading", { name: "Proof Rev A" })).toBeVisible();

  // Wrong file type is refused with a plain message
  await page.locator("#artwork-file").setInputFiles({ name: "logo.cdr", mimeType: "application/octet-stream", buffer: Buffer.from("x") });
  await expect(page.getByRole("alert").filter({ hasText: "Export from CorelDRAW as PDF or SVG" })).toBeVisible();

  // Real artwork
  await page.locator("#artwork-file").setInputFiles({ name: "fascia.svg", mimeType: "image/svg+xml", buffer: Buffer.from(SVG) });
  await expect(page.getByText("fascia.svg")).toBeVisible({ timeout: 20_000 });

  // Size: type the width, height follows the artwork's shape
  await page.getByLabel(/^Width \(mm\)/).fill("2400");
  await expect(page.getByLabel(/^Height \(mm\)/)).toHaveValue("600");
  await page.getByRole("button", { name: "Save size" }).click();
  await expect(page.getByRole("heading", { name: "3. Signs and materials" })).toBeVisible();
  await expect(page.getByText("Sign 1")).toBeVisible();

  // Material on the first sign
  await page.getByRole("button", { name: "Add a material" }).click();
  const materialForm = page.getByRole("form", { name: "New material" });
  await materialForm.getByLabel(/^Material/).fill("ACM 3 mm white");
  await materialForm.getByRole("button", { name: "Add material" }).click();
  await expect(page.getByText("ACM 3 mm white")).toBeVisible();

  // Export
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Create PDF" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^J-\d{4}-0001 Rev A\.pdf$/);
  const pdf = await PDFDocument.load(await readFile((await download.path())!));
  const pages = pdf.getPages();
  // Page 1: A3 landscape proof sheet
  expect(Math.round(pages[0].getWidth() / PT_PER_MM)).toBe(420);
  expect(Math.round(pages[0].getHeight() / PT_PER_MM)).toBe(297);
  // Last page: the artwork at exactly 2400 × 600 mm (UserUnit used past 5080 mm only)
  const last = pages[pages.length - 1];
  expect(last.getWidth() / PT_PER_MM).toBeCloseTo(2400, 0);
  expect(last.getHeight() / PT_PER_MM).toBeCloseTo(600, 0);

  // The PDF was saved against the proof, and Rev A shows on the job
  await expect(page.getByRole("link", { name: "Last PDF" })).toBeVisible();
  await page.goto(page.url().replace(/\/proofs\/.*/, ""));
  await expect(page.getByRole("link", { name: /Rev A.*2400 × 600 mm.*Draft/ })).toBeVisible();
});
