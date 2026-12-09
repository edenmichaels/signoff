import { expect, test } from "@playwright/test";
import { createServer, type Server } from "node:http";
import { createShopThroughUi, signInNewUser } from "./helpers";

// A stand-in for OpenStreetMap so the test doesn't depend on the internet.
let server: Server;
let lastQuery = "";
test.beforeAll(async () => {
  server = createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    if (req.url?.startsWith("/search")) {
      res.end(JSON.stringify(req.url.includes("postalcode=4006") ? [{ lat: "-27.4510", lon: "153.0440" }] : []));
      return;
    }
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      lastQuery = decodeURIComponent(body.replace(/\+/g, " "));
      res.end(
        JSON.stringify({
          elements: [
            { type: "node", id: 11, lat: -27.46, lon: 153.05, tags: { name: "Newstead Acrylics", phone: "07 3333 3333", website: "https://newstead.test", "addr:street": "Ann St", "addr:postcode": "4006" } },
            { type: "way", id: 22, center: { lat: -27.6, lon: 153.1 }, tags: { name: "Southside Plastics" } },
          ],
        }),
      );
    });
  });
  await new Promise<void>((resolve) => server.listen(3299, "127.0.0.1", resolve));
});
test.afterAll(() => server.close());

test("find acrylic suppliers near a postcode, star one and it becomes a favourite supplier", async ({ page }) => {
  await signInNewUser(page, "finder");
  await createShopThroughUi(page, "Demo Signs");
  await page.goto("/materials/suppliers");
  await page.getByRole("link", { name: "Find suppliers nearby" }).click();

  await page.getByLabel("Postcode").fill("40");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("Enter a 4-digit postcode, like 4006.")).toBeVisible();

  await page.getByLabel("Postcode").fill("4006");
  await page.getByLabel("How far").selectOption("25");
  await page.getByLabel("Looking for").selectOption({ label: "Acrylic and plastics" });
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("heading", { name: "2 found on OpenStreetMap" })).toBeVisible();
  expect(lastQuery).toContain("around:25000,-27.45100,153.04400");
  expect(lastQuery).toContain("acrylic|plastic");
  // Nearest first, with distance
  await expect(page.getByRole("listitem").first()).toContainText("Newstead Acrylics");
  await expect(page.getByRole("listitem").first()).toContainText("km");
  await expect(page.getByLabel("Looking for")).toHaveValue("acrylic");
  await expect(page.getByRole("link", { name: "Search Google Maps too ↗" })).toHaveAttribute(
    "href",
    /google\.com\/maps\/search\/acrylic%20plastics%20supplier%20near%204006/,
  );

  // Save one: details come across, the orders email still has to be typed
  await page.getByRole("link", { name: "Save Newstead Acrylics as a supplier" }).click();
  await expect(page.getByLabel("Supplier name")).toHaveValue("Newstead Acrylics");
  await expect(page.getByLabel("Phone")).toHaveValue("07 3333 3333");
  await page.getByRole("button", { name: "Add supplier" }).click();
  await expect(page.getByText("Email is required.")).toBeVisible();
  await page.getByLabel("Orders email").fill("orders@newstead.test");
  await page.getByRole("button", { name: "Add supplier" }).click();

  // It's starred and listed first
  await page.waitForURL(/\/materials\/suppliers$/);
  await expect(page.getByRole("button", { name: "Unstar Newstead Acrylics" })).toBeVisible();

  // Searching again shows it as saved
  await page.getByRole("link", { name: "Find suppliers nearby" }).click();
  await page.getByLabel("Postcode").fill("4006");
  await page.getByLabel("Looking for").selectOption({ label: "Acrylic and plastics" });
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("listitem").first()).toContainText("★ Saved");

  // Unknown postcode says so
  await page.getByLabel("Postcode").fill("9999");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("Couldn't find postcode 9999.")).toBeVisible();
});

test("paste a business from Google Maps and it fills in a new favourite supplier", async ({ page }) => {
  await signInNewUser(page, "paster");
  await createShopThroughUi(page, "Demo Signs");
  await page.goto("/materials/suppliers/find");
  const paste = page.getByRole("form", { name: "Paste from Google Maps" });
  await paste.getByRole("button", { name: "Fill in a new supplier" }).click();
  await expect(paste.getByText("Paste a Google Maps link or the business details first.")).toBeVisible();

  await paste
    .getByLabel("Link or details")
    .fill("Brisbane Acrylics\n4.6\n(38)\nPlastic fabrication service\n12 Example St, Newstead QLD 4006\nbrisbaneacrylics.com.au\n(07) 3252 1234");
  await paste.getByRole("button", { name: "Fill in a new supplier" }).click();
  await page.waitForURL(/\/materials\/suppliers\/new\?/);
  await expect(page.getByText("Filled in from Google Maps.")).toBeVisible();
  await expect(page.getByLabel("Supplier name")).toHaveValue("Brisbane Acrylics");
  await expect(page.getByLabel("Phone")).toHaveValue("(07) 3252 1234");
  await expect(page.getByLabel("Website")).toHaveValue("https://brisbaneacrylics.com.au");
  await expect(page.getByLabel("Address")).toHaveValue("12 Example St, Newstead QLD 4006");
  await page.getByLabel("Orders email").fill("sales@brisbaneacrylics.test");
  await page.getByRole("button", { name: "Add supplier" }).click();
  await page.waitForURL(/\/materials\/suppliers$/);
  await expect(page.getByRole("button", { name: "Unstar Brisbane Acrylics" })).toBeVisible();
});
