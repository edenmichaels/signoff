import type { Metadata } from "next";
import Link from "next/link";
import { productFormData } from "../data";
import { ImportForm } from "./import-form";

export const metadata: Metadata = { title: "Import materials" };

export default async function ImportPage() {
  const { categories, suppliers } = await productFormData();
  return (
    <main className="page max-w-5xl">
      <Link href="/materials" className="text-accent underline">
        ← Materials
      </Link>
      <h1 className="page-title">Import from a spreadsheet</h1>
      <div className="card flex flex-col gap-2">
        <p>
          In Excel, use <strong>File &gt; Save As</strong> and pick <strong>CSV (Comma delimited)</strong>. Import suppliers first, then
          products. If a supplier or product is already here (same name), it gets updated instead of added twice, so you can re-import
          a new price list any time.
        </p>
        <p className="text-sm text-muted">
          Product types you can use in the Category column: {categories.map((c) => c.name).join(", ")}.
        </p>
      </div>
      <ImportForm categories={categories.map(({ id, name }) => ({ id, name }))} suppliers={suppliers} />
    </main>
  );
}
