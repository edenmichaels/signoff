import type { Metadata } from "next";
import Link from "next/link";
import { HintBar } from "@/components/help";
import { notFound, redirect } from "next/navigation";
import { requireShop } from "@/lib/data/session";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { updateSupplier } from "../../actions";
import { SupplierForm } from "../../supplier-form";

export const metadata: Metadata = { title: "Supplier" };

export default async function SupplierPage({ params }: PageProps<"/materials/suppliers/[id]">) {
  const { id } = await params;
  const { active } = await requireShop();
  if (!can.manageMaterials(active.role)) redirect("/materials");
  const supabase = await createClient();
  const { data: supplier } = await supabase.from("suppliers").select("*").eq("id", id).maybeSingle();
  if (!supplier) notFound();
  return (
    <main className="page max-w-3xl">
      <Link href="/materials/suppliers" className="text-accent underline">
        ← Suppliers
      </Link>
      <h1 className="page-title">{supplier.name}</h1>
      <HintBar id="supplier-form">A place you buy from. Orders for its products are emailed or phoned through to these details.</HintBar>
      <SupplierForm action={updateSupplier.bind(null, supplier.id)} supplier={supplier} submitLabel="Save supplier" />
    </main>
  );
}
