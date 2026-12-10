import type { Metadata } from "next";
import Link from "next/link";
import { HintBar } from "@/components/help";
import { createProduct } from "../../actions";
import { productFormData } from "../../data";
import { ProductForm } from "../../product-form";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage({ searchParams }: PageProps<"/materials/products/new">) {
  const { categories, suppliers } = await productFormData();
  const category = (await searchParams).category;
  return (
    <main className="page max-w-3xl">
      <Link href="/materials" className="text-accent underline">
        ← Materials
      </Link>
      <h1 className="page-title">Add product</h1>
      <HintBar id="materials-product">A product you buy. Its price is used on quotes; its size is used to work out what to order.</HintBar>
      {suppliers.length === 0 ? (
        <div className="card">
          <p className="font-semibold">Add a supplier first.</p>
          <p className="text-muted">Every product comes from a supplier, so orders know who to go to.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/materials/suppliers/new" className="btn-primary">
              Add supplier
            </Link>
            <Link href="/materials/import" className="btn-secondary">
              Import a list
            </Link>
          </div>
        </div>
      ) : (
        <ProductForm
          action={createProduct}
          categories={categories}
          suppliers={suppliers}
          defaultCategoryId={typeof category === "string" ? category : null}
          submitLabel="Add product"
        />
      )}
    </main>
  );
}
