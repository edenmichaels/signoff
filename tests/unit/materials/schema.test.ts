import { describe, expect, it } from "vitest";
import { productSchema } from "@/lib/materials/schema";

const base = {
  category_id: "00000000-0000-4000-8000-000000000001",
  supplier_id: "00000000-0000-4000-8000-000000000002",
  name: "ACM 3 mm",
  price: "89.00",
  price_unit: "per_sheet",
};

describe("product form", () => {
  it("turns the price into cents", () => {
    expect(productSchema.parse(base).price).toBe(8900);
  });
  it("refuses a price over a million dollars with a plain message, not a database error", () => {
    const r = productSchema.safeParse({ ...base, price: "99999999" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toMatch(/over \$1,000,000/);
  });
  it("only accepts a full web address for the datasheet", () => {
    expect(productSchema.safeParse({ ...base, datasheet_url: "not a url" }).success).toBe(false);
    expect(productSchema.parse({ ...base, datasheet_url: "https://example.com/acm.pdf" }).datasheet_url).toBe("https://example.com/acm.pdf");
    expect(productSchema.parse({ ...base, datasheet_url: "" }).datasheet_url).toBeNull();
  });
});
