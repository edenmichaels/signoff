import type { Metadata } from "next";
import Link from "next/link";
import { HintBar } from "@/components/help";
import { redirect } from "next/navigation";
import { requireShop } from "@/lib/data/session";
import { can } from "@/lib/shops/roles";
import { FinderForm } from "./finder-form";
import { PasteForm } from "./paste-form";

export const metadata: Metadata = { title: "Find suppliers nearby" };
// Map searches can take a while when the free servers are busy.
export const maxDuration = 60;

export default async function FindSuppliersPage() {
  const { active } = await requireShop();
  if (!can.manageMaterials(active.role)) redirect("/materials");
  const postcode = active.shop.address?.match(/\b\d{4}\b(?!.*\b\d{4}\b)/)?.[0] ?? "";
  return (
    <main className="page max-w-5xl">
      <Link href="/materials/suppliers" className="text-accent underline">
        ← Suppliers
      </Link>
      <h1 className="page-title">Find suppliers nearby</h1>
      <HintBar id="supplier-finder" next="Save the ones you use as suppliers, then add their orders email.">
        Searches the free OpenStreetMap for sign suppliers near a postcode. It won&apos;t know every business, so you can run the same
        search in Google Maps too.
      </HintBar>
      <FinderForm defaultPostcode={postcode} />
      <PasteForm />
    </main>
  );
}
