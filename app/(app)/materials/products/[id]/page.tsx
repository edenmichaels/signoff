import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateProduct } from "../../actions";
import { productFormData } from "../../data";
import { ProductForm } from "../../product-form";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: PageProps<"/materials/products/[id]">) {
  const { id } = await params;
  const { supabase, categories, suppliers } = await productFormData();
  const { data: product } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
  if (!product) notFound();
  return (
    <main className="page max-w-3xl">
      <Link href={`/materials?category=${product.category_id}`} className="text-accent underline">
        ← Materials
      </Link>
      <h1 className="page-title">{product.name}</h1>
      <ProductForm
        action={updateProduct.bind(null, product.id)}
        product={product}
        categories={categories}
        suppliers={suppliers}
        submitLabel="Save product"
      />
    </main>
  );
}
