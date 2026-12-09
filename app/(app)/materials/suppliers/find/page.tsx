import type { Metadata } from "next";
import Link from "next/link";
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
      <p className="text-muted">
        Searches the free OpenStreetMap for businesses near a postcode. It won&apos;t know every business, so there&apos;s also a button
        to run the same search in Google Maps. Star the ones you use to save them as your suppliers.
      </p>
      <FinderForm defaultPostcode={postcode} />
      <PasteForm />
    </main>
  );
}
