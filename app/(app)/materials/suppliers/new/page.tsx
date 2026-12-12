import type { Metadata } from "next";
import Link from "next/link";
import { HintBar } from "@/components/help";
import { redirect } from "next/navigation";
import { requireShop } from "@/lib/data/session";
import { can } from "@/lib/shops/roles";
import { createSupplier } from "../../actions";
import { SupplierForm } from "../../supplier-form";

export const metadata: Metadata = { title: "Add supplier" };

const PREFILL = ["name", "phone", "email", "website", "address", "osm_id"] as const;

export default async function NewSupplierPage({ searchParams }: PageProps<"/materials/suppliers/new">) {
  const { active } = await requireShop();
  if (!can.manageMaterials(active.role)) redirect("/materials");
  const sp = await searchParams;
  const prefill: Record<string, string> = {};
  for (const k of PREFILL) {
    const v = sp[k];
    if (typeof v === "string" && v.length <= 500) prefill[k] = v;
  }
  return (
    <main className="page max-w-3xl">
      <Link href="/materials/suppliers" className="text-accent underline">
        ← Suppliers
      </Link>
      <h1 className="page-title">Add supplier</h1>
      <HintBar id="supplier-form">A place you buy from. Orders for its products are emailed or phoned through to these details.</HintBar>
      {sp.from === "google" ? (
        <p className="card">
          Filled in from Google Maps. Check the details and <strong>add their orders email</strong> (it&apos;s usually on their
          website). This supplier will be starred as a favourite.
        </p>
      ) : null}
      {prefill.osm_id ? (
        <p className="card">
          Check the details from the map. <strong>Add their orders email</strong> if it&apos;s missing (it&apos;s usually on their
          website). This supplier will be starred as a favourite.
        </p>
      ) : null}
      <SupplierForm
        action={createSupplier}
        submitLabel="Add supplier"
        prefill={sp.from === "google" ? { ...prefill, favourite: "on" } : prefill}
      />
    </main>
  );
}
