import { productRow, productSchema, supplierSchema, PRICE_UNITS } from "./schema";

/** Reads a CSV file (as Excel saves it) into rows keyed by tidied header names. */
export function parseCsv(text: string): Record<string, string>[] {
  const records: string[][] = [];
  let field = "";
  let row: string[] = [];
  let quoted = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(field);
      records.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    records.push(row);
  }
  const nonEmpty = records.filter((r) => r.some((v) => v.trim()));
  if (nonEmpty.length === 0) return [];
  const headers = nonEmpty[0].map(headerKey);
  return nonEmpty.slice(1).map((r) => Object.fromEntries(headers.map((h, i) => [h, (r[i] ?? "").trim()])));
}

const ALIASES: Record<string, string> = {
  supplier_name: "name",
  company: "name",
  phone_number: "phone",
  telephone: "phone",
  ph: "phone",
  e_mail: "email",
  email_address: "email",
  web: "website",
  url: "website",
  product: "name",
  product_name: "name",
  code: "supplier_code",
  sku: "supplier_code",
  colour: "colour_name",
  color: "colour_name",
  color_code: "colour_code",
  unit: "price_unit",
  priced: "price_unit",
};

function headerKey(h: string): string {
  const k = h
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  return ALIASES[k] ?? k;
}

type Result<T> = { ok: true; data: T } | { ok: false; message: string };

export function supplierFromRow(row: Record<string, string>): Result<ReturnType<typeof supplierSchema.parse>> {
  const r = supplierSchema.safeParse({
    name: row.name ?? "",
    branch: row.branch,
    phone: row.phone ?? "",
    email: row.email ?? "",
    website: row.website,
    address: row.address,
    notes: row.notes,
  });
  return r.success ? { ok: true, data: r.data } : { ok: false, message: r.error.issues[0]?.message ?? "Check this row." };
}

function priceUnit(v: string | undefined): string {
  const k = (v ?? "").toLowerCase().replace(/[^a-z]/g, "");
  const map: Record<string, string> = {
    perlm: "per_lm", lm: "per_lm", perlinearmetre: "per_lm", permetre: "per_lm", metre: "per_lm",
    perroll: "per_roll", roll: "per_roll",
    persheet: "per_sheet", sheet: "per_sheet",
    perlength: "per_length", length: "per_length",
    perunit: "per_unit", unit: "per_unit", each: "per_unit", ea: "per_unit",
  };
  return map[k] ?? (PRICE_UNITS as readonly string[]).find((u) => u === v) ?? "";
}

function byName<T extends { name: string }>(list: T[], name: string | undefined) {
  const n = (name ?? "").trim().toLowerCase();
  return list.find((x) => x.name.trim().toLowerCase() === n);
}

export function productFromRow(
  row: Record<string, string>,
  categories: { id: string; name: string }[],
  suppliers: { id: string; name: string }[],
): Result<ReturnType<typeof productRow>> {
  const category = byName(categories, row.category);
  if (!category) return { ok: false, message: `No category called "${row.category ?? ""}".` };
  const supplier = byName(suppliers, row.supplier);
  if (!supplier) return { ok: false, message: `No supplier called "${row.supplier ?? ""}". Import suppliers first.` };
  const r = productSchema.safeParse({
    ...row,
    category_id: category.id,
    supplier_id: supplier.id,
    price: row.price ?? "",
    price_unit: priceUnit(row.price_unit),
    indoor_outdoor: (row.indoor_outdoor ?? "").toLowerCase(),
    film_type: (row.film_type ?? "").toLowerCase(),
    needs_laminate_outdoors: /^(y|yes|true|1)$/i.test(row.needs_laminate_outdoors ?? "") ? "true" : "false",
  });
  return r.success ? { ok: true, data: productRow(r.data) } : { ok: false, message: r.error.issues[0]?.message ?? "Check this row." };
}
