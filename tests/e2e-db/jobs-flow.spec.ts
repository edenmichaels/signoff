import { expect, test } from "@playwright/test";
import { createShopThroughUi, signInNewUser } from "./helpers";

const year = new Date().getFullYear();

test("create a customer and job, move it across the board, and keep it from other shops", async ({
  page,
  browser,
}) => {
  await signInNewUser(page, "owner");
  await createShopThroughUi(page, "Demo Signs");
  await expect(page.getByText("No jobs yet.")).toBeVisible();

  // Customer and site
  await page.goto("/customers/new");
  await page.getByLabel("Customer or business name").fill("Bean There Cafe");
  await page.getByLabel("Phone", { exact: true }).fill("0400 000 000");
  await page.getByRole("button", { name: "Save customer" }).click();
  await expect(page.getByRole("heading", { name: "Bean There Cafe" })).toBeVisible();
  await page.getByLabel("Site address").fill("12 Example St, Brisbane");
  await page.getByRole("button", { name: "Add site" }).click();
  await expect(page.getByText("Site added.")).toBeVisible();

  // Job
  await page.getByRole("link", { name: "New job for this customer" }).click();
  await page.waitForURL(/\/jobs\/new/);
  await page.getByLabel("Job title").fill("Shopfront fascia");
  await page.getByLabel("Site", { exact: true }).selectOption({ label: "12 Example St, Brisbane" });
  await page.getByRole("button", { name: "Create job" }).click();
  await expect(page.getByText(`J-${year}-0001`)).toBeVisible();
  const jobUrl = page.url();

  // Board
  await page.getByRole("link", { name: "Jobs", exact: true }).click();
  const card = page.getByRole("article", { name: /Shopfront fascia/ });
  const column = (name: string) => page.getByRole("region", { name: new RegExp(`^${name}`) });
  await expect(column("Enquiry").getByRole("article")).toHaveCount(1);
  // On a computer "Move to…" sits behind the ⋯ button on the card.
  const moveTo = async (label: string) => {
    await card.getByRole("button", { name: /^Move .* to…$/ }).click();
    await card.getByRole("button", { name: label, exact: true }).click();
  };

  await moveTo("Quoted");
  await expect(column("Quoted").getByRole("article")).toHaveCount(1);
  await moveTo("Proofing");
  await expect(column("Proofing").getByRole("article")).toHaveCount(1);

  // Can't approve without an approved proof
  await moveTo("Approved");
  await expect(page.getByRole("alert").filter({ hasText: /approved proof/i })).toBeVisible();
  await page.reload();
  await expect(column("Proofing").getByRole("article")).toHaveCount(1);

  // Someone from another shop can't see it
  const other = await browser.newPage();
  await signInNewUser(other, "rival");
  await createShopThroughUi(other, "Rival Signs");
  await expect(other.getByText("No jobs yet.")).toBeVisible();
  await other.goto(jobUrl);
  await expect(other.getByRole("heading", { name: /couldn.t find that page/i })).toBeVisible();
  await other.close();
});

test("an invited installer only sees jobs assigned to them and can't reach settings", async ({
  page,
  browser,
}) => {
  await signInNewUser(page, "boss");
  await createShopThroughUi(page, "Invite Signs");

  const installerPage = await browser.newPage();
  const installerEmail = `installer-${Date.now()}@test.local`;

  await page.goto("/settings");
  await page.getByLabel(/^Email/).fill(installerEmail);
  await page.getByLabel("Role", { exact: true }).selectOption("installer");
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(/Invite saved/)).toBeVisible();

  // Office makes two jobs
  await page.goto("/customers/new");
  await page.getByLabel("Customer or business name").fill("Corner Store");
  await page.getByRole("button", { name: "Save customer" }).click();
  await page.getByRole("link", { name: "New job for this customer" }).click();
  await page.waitForURL(/\/jobs\/new/);
  await page.getByLabel("Job title").fill("Unassigned job");
  await page.getByRole("button", { name: "Create job" }).click();
  await expect(page.getByText(/J-\d{4}-0001/)).toBeVisible();

  // Installer signs in (accepting the invite), then the boss assigns a job to them
  const { createClient } = await import("@supabase/supabase-js");
  const admin = createClient(process.env.SUPABASE_TEST_URL!, process.env.SUPABASE_TEST_SECRET_KEY!);
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email: installerEmail });
  await installerPage.goto(
    `/auth/callback?token_hash=${link.data.properties!.hashed_token}&type=email&next=/jobs`,
  );
  await expect(installerPage.getByText("No jobs assigned to you yet.")).toBeVisible();
  await expect(installerPage.getByRole("link", { name: "Settings" })).toHaveCount(0);

  await page.goto("/customers");
  await page.getByRole("link", { name: "Corner Store" }).click();
  await page.getByRole("link", { name: "New job for this customer" }).click();
  await page.waitForURL(/\/jobs\/new/);
  await page.getByLabel("Job title").fill("Install job");
  await page.getByLabel("Assigned to").selectOption({ label: `${installerEmail} (Installer)` });
  await page.getByRole("button", { name: "Create job" }).click();
  await expect(page.getByText(/J-\d{4}-0002/)).toBeVisible();

  await installerPage.reload();
  await expect(installerPage.getByRole("listitem").filter({ hasText: "Install job" })).toBeVisible();
  await expect(installerPage.getByText("Unassigned job")).toHaveCount(0);
  await installerPage.goto("/settings");
  await expect(installerPage).toHaveURL(/\/jobs$/);
  await installerPage.close();
});
