import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireShop } from "@/lib/data/session";
import { can } from "@/lib/shops/roles";
import { createSupplier } from "../../actions";
import { SupplierForm } from "../../supplier-form";

export const metadata: Metadata = { title: "Add supplier" };

export default async function NewSupplierPage() {
  const { active } = await requireShop();
  if (!can.manageMaterials(active.role)) redirect("/materials");
  return (
    <main className="page max-w-3xl">
      <Link href="/materials/suppliers" className="text-accent underline">
        ← Suppliers
      </Link>
      <h1 className="page-title">Add supplier</h1>
      <SupplierForm action={createSupplier} submitLabel="Add supplier" />
    </main>
  );
}
