"use client";

import { useState, useTransition } from "react";
import { HelpTip } from "@/components/help";
import { parseCsv, productFromRow, supplierFromRow } from "@/lib/materials/csv";
import { STARTER_SUPPLIER, starterListCsv } from "@/lib/materials/starter-list";
import { importProducts, importSuppliers, type ImportResult } from "../actions";

type Kind = "suppliers" | "products";

const TEMPLATES: Record<Kind, string> = {
  suppliers: "Name,Branch,Phone,Email,Website,Address,Notes\nSign Supplies Co,Brisbane,07 3000 0000,orders@example.com,,,\n",
  products:
    "Category,Supplier,Name,Supplier code,Colour,Colour code,Roll width mm,Roll length m,Sheet w mm,Sheet h mm,Length mm,Price,Price unit,Indoor outdoor,Film type,Needs laminate outdoors\n" +
    "Vinyl,Sign Supplies Co,Cast vinyl gloss white,951-010,White,951-010,1260,50,,,,14.50,per lm,outdoor,cast,no\n" +
    "ACM,Sign Supplies Co,ACM 3 mm white/white,ACM3WW,White,,,,2440,1220,,89.00,per sheet,outdoor,,\n",
};

type Checked = { row: number; ok: boolean; label: string; message: string; data: Record<string, string> };

export function ImportForm({
  categories,
  suppliers,
}: {
  categories: { id: string; name: string }[];
  suppliers: { id: string; name: string }[];
}) {
  const [kind, setKind] = useState<Kind>("suppliers");
  const [checked, setChecked] = useState<Checked[] | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, start] = useTransition();

  async function onFile(file: File | undefined) {
    setResult(null);
    setFileError(null);
    setChecked(null);
    if (!file) return;
    if (!/\.csv$/i.test(file.name)) {
      setFileError("That isn't a CSV file. In Excel use File > Save As > CSV (Comma delimited).");
      return;
    }
    if (file.size > 2_000_000) {
      setFileError("That file is too big (over 2 MB).");
      return;
    }
    const rows = parseCsv(await file.text());
    if (rows.length === 0) {
      setFileError("No rows found. The first row should be the column headings.");
      return;
    }
    setChecked(
      rows.map((data, i) => {
        // Suppliers named in the products file may be about to be imported too; check against what's saved now.
        const r = kind === "suppliers" ? supplierFromRow(data) : productFromRow(data, categories, suppliers);
        return { row: i + 2, ok: r.ok, label: data.name ?? "", message: r.ok ? "Ready" : r.message, data };
      }),
    );
  }

  const good = checked?.filter((c) => c.ok) ?? [];
  const bad = checked?.filter((c) => !c.ok) ?? [];

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="card flex flex-col gap-3">
        <legend className="font-semibold">What&apos;s in the file?</legend>
        <div className="flex flex-wrap gap-4">
          {(["suppliers", "products"] as const).map((k) => (
            <label key={k} className="flex items-center gap-2">
              <input
                type="radio"
                name="kind"
                value={k}
                checked={kind === k}
                onChange={() => {
                  setKind(k);
                  setChecked(null);
                  setResult(null);
                }}
              />
              {k === "suppliers" ? "Suppliers" : "Products and prices"}
            </label>
          ))}
        </div>
        <a
          className="self-start text-accent underline"
          download={`signoff-${kind}-template.csv`}
          href={`data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATES[kind])}`}
        >
          Download a blank {kind} template
        </a>
        {kind === "products" ? (
          <div className="flex flex-col gap-1">
            <a
              className="self-start text-accent underline"
              download="signoff-starter-materials.csv"
              href={`data:text/csv;charset=utf-8,${encodeURIComponent(starterListCsv())}`}
            >
              Download starter list
            </a>
            <p className="text-sm text-muted">
              About 25 common sheets, vinyls, laminates, aluminium lengths and fixings. Fill in your own prices (and change &quot;{STARTER_SUPPLIER}&quot; to your supplier) before importing.
            </p>
          </div>
        ) : null}
        <div className="flex items-center gap-1.5">
          <label htmlFor="csv-file" className="font-semibold">
            CSV file
          </label>
          <HelpTip label="a CSV file">A plain spreadsheet file. In Excel: File &gt; Save As &gt; CSV (Comma delimited).</HelpTip>
        </div>
        <input
          key={kind}
          id="csv-file"
          type="file"
          accept=".csv,text/csv"
          className="field py-2"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        {fileError ? (
          <p role="alert" className="font-semibold text-danger">
            {fileError}
          </p>
        ) : null}
      </fieldset>

      {checked ? (
        <section aria-labelledby="preview-h" className="flex flex-col gap-3">
          <div className="flex items-center gap-1.5">
            <h2 id="preview-h" className="font-heading text-xl font-bold">
              Check before importing
            </h2>
            <HelpTip label="the check">Rows with a problem are skipped. Fix them in your file and import it again; matching names get updated.</HelpTip>
          </div>
          <p role="status">
            {good.length} row{good.length === 1 ? "" : "s"} ready
            {bad.length ? `, ${bad.length} with a problem (these will be skipped)` : ""}.
          </p>
          <p className="text-sm text-muted">Nothing is saved until you press Import. Row numbers match your spreadsheet (row 1 is the headings).</p>
          <div className="card max-h-[28rem] overflow-auto p-0">
            <table className="table">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Name</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {checked.map((c) => (
                  <tr key={c.row}>
                    <td>{c.row}</td>
                    <td>{c.label}</td>
                    <td className={c.ok ? "text-green-800" : "font-semibold text-danger"}>{c.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <button
              type="button"
              className="btn-primary"
              disabled={pending || good.length === 0}
              onClick={() =>
                start(async () => {
                  const rows = good.map((g) => g.data);
                  setResult(kind === "suppliers" ? await importSuppliers(rows) : await importProducts(rows));
                  setChecked(null);
                })
              }
            >
              {pending ? "Importing…" : `Import ${good.length} ${kind}`}
            </button>
          </div>
        </section>
      ) : null}

      {result ? (
        <div role="status" className={`card flex flex-col gap-2 ${result.ok ? "border-green-700" : "border-danger"}`}>
          <p className="font-semibold">{result.message}</p>
          {result.skipped.length ? (
            <ul className="list-disc pl-5 text-danger">
              {result.skipped.map((s) => (
                <li key={s.row}>
                  Row {s.row}: {s.message}
                </li>
              ))}
            </ul>
          ) : null}
          {result.ok && kind === "suppliers" ? <p className="text-muted">Now import products, or add them one by one.</p> : null}
        </div>
      ) : null}
    </div>
  );
}
