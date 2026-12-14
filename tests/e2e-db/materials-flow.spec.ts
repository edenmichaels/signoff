import { devices, expect, test } from "@playwright/test";
import { createShopThroughUi, signInNewUser } from "./helpers";

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="300" viewBox="0 0 1200 300">
<rect width="1200" height="300" fill="#1c1917"/><text x="600" y="190" font-size="140" text-anchor="middle" fill="#fff">BEAN</text></svg>`;

const SUPPLIERS_CSV = `Supplier Name,Branch,Phone Number,E-mail
Sign Supplies Co,Brisbane,07 3000 0000,orders@signsupplies.test
Metal Mart,,07 3111 1111,sales@metalmart.test
No Phone Pty Ltd,,,x@y.test
`;

const PRODUCTS_CSV = `Category,Supplier,Name,Code,Colour,Colour code,Roll width mm,Roll length m,Sheet w mm,Sheet h mm,Price,Price unit,Indoor outdoor,Film type
Vinyl,Sign Supplies Co,Cast vinyl gloss white,951-010,White,951-010,1260,50,,,14.50,per lm,outdoor,cast
Vinyl,Sign Supplies Co,Economy calendered white,641-010,White,641-010,1260,50,,,6.00,per lm,outdoor,calendered
ACM,Metal Mart,ACM 3 mm white/white,ACM3WW,White,,,,2440,1220,89.00,per sheet,outdoor,
Wood,Metal Mart,Pine board,,,,,,,,5,each,,
`;

test("approving a proof produces a correct order list, split by supplier, minus what's in the rack", async ({ page, browser }) => {
  test.setTimeout(180_000);
  await signInNewUser(page, "owner");
  await createShopThroughUi(page, "Demo Signs");

  // Suppliers and products from spreadsheets
  await page.getByRole("link", { name: "Materials" }).click();
  await page.getByRole("link", { name: "Import from a spreadsheet" }).click();
  await page.locator("#csv-file").setInputFiles({ name: "suppliers.csv", mimeType: "text/csv", buffer: Buffer.from(SUPPLIERS_CSV) });
  await expect(page.getByText("2 rows ready, 1 with a problem")).toBeVisible();
  await expect(page.getByText("Phone number is required.")).toBeVisible();
  await page.getByRole("button", { name: "Import 2 suppliers" }).click();
  await expect(page.getByText("2 suppliers saved.")).toBeVisible();

  await page.getByLabel("Products and prices").check();
  await page.locator("#csv-file").setInputFiles({ name: "products.csv", mimeType: "text/csv", buffer: Buffer.from(PRODUCTS_CSV) });
  await expect(page.getByText("3 rows ready, 1 with a problem")).toBeVisible();
  await expect(page.getByText('No category called "Wood".')).toBeVisible();
  await page.getByRole("button", { name: "Import 3 products" }).click();
  await expect(page.getByText("3 products saved.")).toBeVisible();

  // Products show by category with their price
  await page.goto("/materials");
  await expect(page.getByRole("cell", { name: /^Cast vinyl gloss white White/ })).toBeVisible();
  await expect(page.getByText("$14.50")).toBeVisible();
  await page.getByRole("link", { name: "ACM", exact: true }).click();
  await expect(page.getByRole("cell", { name: /^ACM 3 mm white\/white/ })).toBeVisible();
  await expect(page.getByText("2,440 × 1,220 mm sheet")).toBeVisible();

  // A curved job, so calendered vinyl gets a warning
  await page.goto("/customers/new");
  await page.getByLabel("Customer or business name").fill("Bean There Cafe");
  await page.getByRole("button", { name: "Save customer" }).click();
  await page.getByRole("link", { name: "New job for this customer" }).click();
  await page.getByLabel("Job title").fill("Shopfront fascia");
  await page.getByRole("combobox", { name: "Curved surface?" }).selectOption("yes");
  await page.getByRole("button", { name: "Create job" }).click();
  await page.waitForURL(/\/jobs\/[0-9a-f-]{36}$/);
  const jobUrl = page.url();

  await page.getByRole("button", { name: "Start a proof", exact: true }).click();
  await page.locator("#artwork-file").setInputFiles({ name: "fascia.svg", mimeType: "image/svg+xml", buffer: Buffer.from(SVG) });
  await expect(page.getByText("fascia.svg")).toBeVisible({ timeout: 20_000 });
  await page.getByLabel(/^Width \(mm\)/).fill("2400");
  await page.getByRole("button", { name: "Save size" }).click();
  await expect(page.getByText("Sign 1")).toBeVisible();

  // Pick materials from the product list
  const addMaterial = async (product: RegExp, covers: string, pct?: string) => {
    const form = page.getByRole("form", { name: "New material" });
    if (!(await form.isVisible())) await page.getByRole("button", { name: "Add a material" }).click();
    const select = form.getByRole("combobox", { name: "From your product list" });
    const value = await select.locator("option", { hasText: product }).getAttribute("value");
    await select.selectOption(value!);
    await form.getByRole("combobox", { name: "Covers" }).selectOption({ label: covers });
    if (pct) await form.getByLabel(/^Coverage %/).fill(pct);
    await form.getByRole("button", { name: "Add material" }).click();
    await expect(page.getByText("Material added.")).toBeVisible();
    await expect(form.getByRole("combobox", { name: "From your product list" })).toHaveValue("");
  };
  await addMaterial(/ACM 3 mm/, "Backing / substrate");
  await addMaterial(/Cast vinyl gloss white/, "Lettering", "30");
  await addMaterial(/Economy calendered/, "Lettering", "10");
  await expect(page.getByText("ACM 3 mm white/white").first()).toBeVisible();

  // Customer approves
  await page.getByRole("button", { name: "Make the customer link" }).click();
  const link = await page.getByRole("textbox", { name: "Customer link" }).inputValue();
  const { defaultBrowserType: _ignored, ...iphone } = devices["iPhone 13"];
  void _ignored;
  const cust = await (await browser.newContext(iphone)).newPage();
  await cust.goto(link);
  await cust.getByLabel("Your full name").fill("Sam Lee");
  await cust.getByRole("checkbox").check();
  await cust.getByRole("button", { name: "Approve Rev A" }).click();
  await expect(cust.getByText(/Approved by Sam Lee/)).toBeVisible();

  // Work out materials on the job
  await page.goto(jobUrl);
  const materials = page.getByRole("region", { name: "Materials" });
  await expect(page.getByRole("note", { name: "Material warnings" })).toContainText("Economy calendered white is calendered vinyl");
  await materials.getByRole("button", { name: "Work out materials" }).click();
  await expect(materials.getByText("Worked out from approved Rev A.")).toBeVisible();
  const row = (name: RegExp) => materials.getByRole("row").filter({ hasText: name });
  await expect(row(/ACM 3 mm/)).toContainText("1 sheet");
  await expect(row(/ACM 3 mm/)).toContainText("$89.00");
  await expect(row(/Cast vinyl gloss white/)).toContainText("0.5 m");
  await expect(row(/Economy calendered/)).toContainText("Sign Supplies Co");

  // ACM is already in the rack; the rest gets ordered
  await materials.getByLabel("ACM 3 mm white/white is in the rack").check();
  await expect(row(/ACM 3 mm/)).toContainText("Not needed");
  await materials.getByRole("button", { name: "Add 2 to orders" }).click();
  await expect(materials.getByText("2 materials added to orders.")).toBeVisible();
  await expect(row(/Cast vinyl gloss white/)).toContainText("On an order, not sent yet");

  // One draft order for Sign Supplies only (nothing from Metal Mart)
  await page.getByRole("link", { name: "Orders", exact: true }).click();
  const toOrder = page.getByRole("region", { name: "To order" });
  await expect(toOrder.getByRole("row")).toHaveCount(2);
  await expect(toOrder.getByRole("link", { name: "Sign Supplies Co" })).toBeVisible();
  await toOrder.getByRole("link", { name: "Sign Supplies Co" }).click();
  await expect(page.getByRole("link", { name: "07 3000 0000" }).first()).toBeVisible();
  await expect(page.getByText("For jobs:")).toContainText("Shopfront fascia");
  const mailto = await page.getByRole("link", { name: "Open in my email app" }).getAttribute("href");
  expect(decodeURIComponent(mailto!)).toContain("0.5 m x Cast vinyl gloss white (code 951-010, White)");
  expect(mailto!.startsWith("mailto:orders%40signsupplies.test")).toBe(true);

  // Phone it through, then it arrives
  await page.getByRole("button", { name: "I phoned it through" }).click();
  await expect(page.getByText(/Sent by phone/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove" })).toHaveCount(0);
  await page.getByRole("button", { name: "It's arrived" }).click();
  await expect(page.getByText(/^Arrived \d/)).toBeVisible();

  await page.goto(jobUrl);
  await expect(row(/Cast vinyl gloss white/)).toContainText("Arrived");
});
