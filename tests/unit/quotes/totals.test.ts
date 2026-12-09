import { describe, expect, it } from "vitest";
import { priceQuote, toPricedProduct, type QuoteForTotals } from "@/lib/quotes/totals";

const acmRow = {
  id: "acm",
  name: "ACM 3 mm white",
  price_minor: 9800,
  price_unit: "per_sheet" as const,
  roll_width_mm: null,
  roll_length_m: null,
  sheet_w_mm: 2440,
  sheet_h_mm: 1220,
  length_mm: null,
  category: { sold_by: "sheet" as const, default_waste_pct: 0 },
};
const vinylRow = {
  ...acmRow,
  id: "vinyl",
  name: "Cast vinyl white",
  price_minor: 1250,
  price_unit: "per_lm" as const,
  roll_width_mm: 610,
  roll_length_m: 25,
  sheet_w_mm: null,
  sheet_h_mm: null,
  category: { sold_by: "roll" as const, default_waste_pct: 10 },
};

const quote = (lines: QuoteForTotals["quote_lines"]): QuoteForTotals => ({ labour_rate_minor: 8500, markup_pct: 40, tax_rate: 10, quote_lines: lines });
const fascia = { sign_type: "Fascia", width_mm: 2400, height_mm: 600, qty: 1, product_id: "acm", vinyl_m2: 1.44, vinyl_product_id: "vinyl", labour_hours: 1.5 };

describe("pricing a saved quote", () => {
  const products = [acmRow, vinylRow].map(toPricedProduct);

  it("adds labour across lines and prices materials together", () => {
    const r = priceQuote(quote([fascia, { ...fascia, sign_type: "Side panel", vinyl_m2: 0.6, labour_hours: 1 }]), products, { kerfMm: 3 })!;
    expect(r.labourHours).toBe(2.5);
    expect(r.totals.totalMinor).toBe(45782); // same job as the quote-lines test: $457.82
    expect(r.notes).toEqual([]);
  });

  it("an empty quote has no total", () => {
    expect(priceQuote(quote([]), products, { kerfMm: 3 })).toBeNull();
  });

  it("flags a quote with something unpriced", () => {
    const r = priceQuote(quote([{ ...fascia, product_id: null }]), products, { kerfMm: 3 })!;
    expect(r.notes).toHaveLength(1);
  });
});
