import { describe, expect, it } from "vitest";
import { parseCsv, productFromRow, supplierFromRow } from "@/lib/materials/csv";

describe("CSV files", () => {
  it("reads quoted values, commas inside quotes and Windows line endings", () => {
    const rows = parseCsv('Name,Phone,Email,Address\r\n"Sign Supplies, Brisbane",07 3000 0000,a@b.co,"1 ""Big"" St"\r\n');
    expect(rows).toEqual([{ name: "Sign Supplies, Brisbane", phone: "07 3000 0000", email: "a@b.co", address: '1 "Big" St' }]);
  });
  it("matches headers loosely", () => {
    const rows = parseCsv("Supplier Name,Phone Number,E-mail\nA,0400 000 000,a@b.co\n");
    expect(supplierFromRow(rows[0])).toEqual({
      ok: true,
      data: expect.objectContaining({ name: "A", phone: "0400 000 000", email: "a@b.co" }),
    });
  });
  it("refuses a supplier with no phone or email, saying which", () => {
    const r = supplierFromRow({ name: "A", phone: "", email: "a@b.co" });
    expect(r).toEqual({ ok: false, message: "Phone number is required." });
  });
});

describe("product rows", () => {
  const categories = [{ id: "11111111-1111-4111-8111-111111111111", name: "Vinyl" }, { id: "22222222-2222-4222-8222-222222222222", name: "ACM" }];
  const suppliers = [{ id: "33333333-3333-4333-8333-333333333333", name: "Sign Supplies Co" }];

  it("links category and supplier by name and turns price into cents", () => {
    const r = productFromRow(
      { category: "vinyl", supplier: "sign supplies co", name: "Cast white", price: "12.99", price_unit: "per lm", roll_width_mm: "610", roll_length_m: "25" },
      categories,
      suppliers,
    );
    expect(r).toEqual({
      ok: true,
      data: expect.objectContaining({ category_id: "11111111-1111-4111-8111-111111111111", supplier_id: "33333333-3333-4333-8333-333333333333", name: "Cast white", price_minor: 1299, price_unit: "per_lm", roll_width_mm: 610 }),
    });
  });
  it("explains an unknown category or supplier", () => {
    expect(productFromRow({ category: "Wood", supplier: "Sign Supplies Co", name: "X", price: "1", price_unit: "per_unit" }, categories, suppliers)).toEqual({
      ok: false,
      message: 'No category called "Wood".',
    });
    expect(productFromRow({ category: "ACM", supplier: "Nobody", name: "X", price: "1", price_unit: "per_sheet" }, categories, suppliers)).toEqual({
      ok: false,
      message: 'No supplier called "Nobody". Import suppliers first.',
    });
  });
});
