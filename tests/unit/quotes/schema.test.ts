import { describe, expect, it } from "vitest";
import { fieldErrors } from "@/lib/forms";
import { quoteLineSchema } from "@/lib/quotes/schema";

const line = (o: Record<string, string> = {}) => ({
  sign_type: "Shopfront fascia",
  width: "2400",
  height: "600",
  qty: "1",
  product_id: "",
  material_name: "3 mm ACM",
  vinyl_m2: "1.44",
  labour_hours: "2.5",
  ...o,
});

describe("quote line form check", () => {
  it("a filled-in line is accepted with sizes in mm", () => {
    expect(quoteLineSchema("mm").parse(line())).toEqual({
      sign_type: "Shopfront fascia",
      qty: 1,
      product_id: null,
      material_name: "3 mm ACM",
      vinyl_m2: 1.44,
      vinyl_product_id: null,
      labour_hours: 2.5,
      width_mm: 2400,
      height_mm: 600,
    });
  });

  it("inch shops get sizes converted to mm", () => {
    expect(quoteLineSchema("in").parse(line({ width: "96", height: "24" }))).toMatchObject({ width_mm: 2438.4, height_mm: 609.6 });
  });

  it("blank vinyl and labour count as 0", () => {
    expect(quoteLineSchema("mm").parse(line({ vinyl_m2: "", labour_hours: "" }))).toMatchObject({ vinyl_m2: 0, labour_hours: 0 });
  });

  it("a linked product must be a real product id", () => {
    const id = "3f2a1c4e-8b7d-4e6f-9a1b-2c3d4e5f6a7b";
    expect(quoteLineSchema("mm").parse(line({ product_id: id })).product_id).toBe(id);
    expect(quoteLineSchema("mm").safeParse(line({ product_id: "not-an-id" })).success).toBe(false);
  });

  it("says what's wrong in plain words", () => {
    const check = (o: Record<string, string>) => {
      const r = quoteLineSchema("mm").safeParse(line(o));
      return r.success ? {} : fieldErrors(r.error);
    };
    expect(check({ sign_type: "" })).toEqual({ sign_type: "Sign type is required." });
    expect(check({ width: "0" })).toEqual({ width: "Width must be more than 0." });
    expect(check({ qty: "1.5" })).toEqual({ qty: "Use a whole number for quantity." });
    expect(check({ qty: "0" })).toEqual({ qty: "Quantity must be at least 1." });
    expect(check({ material_name: "" })).toEqual({ material_name: "Material is required." });
    expect(check({ vinyl_m2: "-1" })).toEqual({ vinyl_m2: "Vinyl m² can't be below 0." });
    expect(check({ labour_hours: "abc" })).toEqual({ labour_hours: "Labour hours must be a number." });
    expect(check({ labour_hours: "1001" })).toEqual({ labour_hours: "Labour hours can be at most 1,000." });
  });

  it("signs over 100 m are refused", () => {
    expect(quoteLineSchema("mm").safeParse(line({ width: "100001" })).success).toBe(false);
  });
});
