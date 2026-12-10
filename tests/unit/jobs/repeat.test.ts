import { describe, expect, it } from "vitest";
import { copyQuoteLines, repeatJobTitle, type RepeatableLine } from "@/lib/jobs/repeat";

describe("repeatJobTitle", () => {
  it("names the old job number and title", () => {
    expect(repeatJobTitle("J-2026-0007", "Shopfront sign")).toBe("Repeat of J-2026-0007: Shopfront sign");
  });

  it("trims stray spaces from the old title", () => {
    expect(repeatJobTitle("J-2026-0007", "  Car decals ")).toBe("Repeat of J-2026-0007: Car decals");
  });

  it("cuts long titles to 200 characters", () => {
    const title = repeatJobTitle("J-2026-0007", "x".repeat(250));
    expect(title).toHaveLength(200);
    expect(title.startsWith("Repeat of J-2026-0007: xxx")).toBe(true);
    expect(title.endsWith("…")).toBe(true);
  });
});

const line = (over: Partial<RepeatableLine>): RepeatableLine => ({
  position: 0,
  sign_type: "ACM panel",
  width_mm: 2400,
  height_mm: 1200,
  qty: 2,
  product_id: "p-acm",
  material_name: "3 mm ACM white",
  vinyl_m2: 1.5,
  vinyl_product_id: "p-vinyl",
  labour_hours: 1.5,
  ...over,
});

describe("copyQuoteLines", () => {
  it("copies every field into the new quote and keeps the order", () => {
    const rows = copyQuoteLines(
      [line({ position: 5, sign_type: "Window decal", product_id: null, vinyl_product_id: null, vinyl_m2: 0 }), line({ position: 2 })],
      "shop-1",
      "quote-new",
    );
    expect(rows).toEqual([
      {
        shop_id: "shop-1",
        quote_id: "quote-new",
        position: 0,
        sign_type: "ACM panel",
        width_mm: 2400,
        height_mm: 1200,
        qty: 2,
        product_id: "p-acm",
        material_name: "3 mm ACM white",
        vinyl_m2: 1.5,
        vinyl_product_id: "p-vinyl",
        labour_hours: 1.5,
      },
      {
        shop_id: "shop-1",
        quote_id: "quote-new",
        position: 1,
        sign_type: "Window decal",
        width_mm: 2400,
        height_mm: 1200,
        qty: 2,
        product_id: null,
        material_name: "3 mm ACM white",
        vinyl_m2: 0,
        vinyl_product_id: null,
        labour_hours: 1.5,
      },
    ]);
  });

  it("returns nothing for an empty quote", () => {
    expect(copyQuoteLines([], "shop-1", "quote-new")).toEqual([]);
  });
});
