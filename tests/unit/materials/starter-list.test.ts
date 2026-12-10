import { describe, expect, it } from "vitest";
import { parseCsv, productFromRow } from "@/lib/materials/csv";
import { STARTER_ITEMS, STARTER_SUPPLIER, starterListCsv } from "@/lib/materials/starter-list";

// The default categories every new shop gets (supabase/migrations/20261210000000_phase4_materials.sql).
const categories = [
  "Vinyl", "Print media", "Laminates", "Wrap films", "Window films", "Application tape", "Magnetic sheet", "ACM", "Acrylic",
  "Polycarbonate", "Corflute", "PVC foam board", "Solid aluminium", "Aluminium lengths", "LED lighting", "Fixings and tapes",
].map((name, i) => ({ id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`, name }));
const suppliers = [{ id: "33333333-3333-4333-8333-333333333333", name: STARTER_SUPPLIER }];

describe("starter material list", () => {
  const rows = parseCsv(starterListCsv());

  it("has a row for every starter item with the price left blank", () => {
    expect(rows).toHaveLength(STARTER_ITEMS.length);
    expect(rows.length).toBeGreaterThanOrEqual(20);
    for (const row of rows) expect(row.price).toBe("");
  });

  it("only lacks a price: each row fails on price alone and imports once a price is filled in", () => {
    for (const row of rows) {
      expect(productFromRow(row, categories, suppliers), row.name).toEqual({ ok: false, message: "Enter the price like 12.99." });
      expect(productFromRow({ ...row, price: "10.00" }, categories, suppliers), row.name).toMatchObject({ ok: true, data: { price_minor: 1000 } });
    }
  });

  it("keeps real sizes", () => {
    const acm = productFromRow({ ...rows.find((r) => r.name.includes("3050"))!, price: "1" }, categories, suppliers);
    expect(acm).toMatchObject({ ok: true, data: { sheet_w_mm: 3050, sheet_h_mm: 1500, price_unit: "per_sheet" } });
    const vinyl = productFromRow({ ...rows.find((r) => r.name.startsWith("Cast cut vinyl"))!, price: "1" }, categories, suppliers);
    expect(vinyl).toMatchObject({ ok: true, data: { roll_width_mm: 1220, roll_length_m: 45.7, film_type: "cast", price_unit: "per_lm" } });
  });

  it("has no duplicate names", () => {
    expect(new Set(rows.map((r) => r.name)).size).toBe(rows.length);
  });
});
