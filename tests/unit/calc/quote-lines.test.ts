import { describe, expect, it } from "vitest";
import { quoteTotals } from "@/lib/calc/quote";
import { quoteMaterials, type PricedProduct, type QuoteLineForCalc } from "@/lib/calc/quote-lines";

const acm: PricedProduct = { id: "acm", name: "ACM 3 mm white", soldBy: "sheet", priceUnit: "per_sheet", wastePct: 0, sheetWMm: 2440, sheetHMm: 1220, priceMinor: 9800 };
const vinyl: PricedProduct = { id: "vinyl", name: "Cast vinyl white", soldBy: "roll", priceUnit: "per_lm", wastePct: 10, rollWidthMm: 610, rollLengthM: 25, priceMinor: 1250 };
const print: PricedProduct = { id: "print", name: "Print media", soldBy: "roll", priceUnit: "per_roll", wastePct: 0, rollWidthMm: 1370, rollLengthM: 50, priceMinor: 31000 };
const products = [acm, vinyl, print];

const line = (o: Partial<QuoteLineForCalc>): QuoteLineForCalc => ({
  signType: "Fascia",
  widthMm: 2400,
  heightMm: 600,
  qty: 1,
  productId: "acm",
  vinylM2: 0,
  vinylProductId: null,
  ...o,
});

describe("quote materials", () => {
  it("two 2400 × 600 ACM panels share one sheet; vinyl m² becomes roll metres with waste", () => {
    const r = quoteMaterials(
      [line({ signType: "Fascia", vinylM2: 1.44, vinylProductId: "vinyl" }), line({ signType: "Side panel", vinylM2: 0.6, vinylProductId: "vinyl" })],
      products,
      { kerfMm: 3 },
    );
    // 2.04 m² ÷ 0.61 m = 3.344 → 3.4 m (same as cut lettering), + 10% = 3.74 → 3.8 m at $12.50
    expect(r.materials).toEqual([
      { qty: 1, unitPriceMinor: 9800 },
      { qty: 3.8, unitPriceMinor: 1250 },
    ]);
    expect(r.notes).toEqual([]);

    const t = quoteTotals({ materials: r.materials, labourHours: 2.5, labourRateMinor: 8500, markupPct: 40, taxRatePct: 10 });
    expect(t.materialCostMinor).toBe(14550); // $98.00 + $47.50
    expect(t.markupMinor).toBe(5820);
    expect(t.subtotalMinor).toBe(41620);
    expect(t.totalMinor).toBe(45782); // $457.82 incl. GST
  });

  it("vinyl priced per roll is charged in whole rolls", () => {
    const r = quoteMaterials([line({ productId: null, vinylM2: 10, vinylProductId: "print" })], products, { kerfMm: 3 });
    // 10 m² ÷ 1.37 m = 7.3 m → 1 roll at $310
    expect(r.materials).toEqual([{ qty: 1, unitPriceMinor: 31000 }]);
  });

  it("a roll used for a sign and for vinyl is added up before rounding to whole rolls", () => {
    // Sign: 2400 × 600 print = 2.4 m. Vinyl: 10 m² ÷ 1.37 m = 7.3 m. Together 9.7 m → 1 roll, not 2.
    const r = quoteMaterials([line({ productId: "print", vinylM2: 10, vinylProductId: "print" })], products, { kerfMm: 3 });
    expect(r.materials).toEqual([{ qty: 1, unitPriceMinor: 31000 }]);
  });

  it("says plainly what it couldn't price", () => {
    const noLength: PricedProduct = { ...print, id: "noLength", name: "Wrap film", rollLengthM: null };
    const r = quoteMaterials(
      [
        line({ signType: "A-frame", productId: null }),
        line({ signType: "Window", productId: "acm", vinylM2: 2, vinylProductId: null }),
        line({ signType: "Panel", productId: "acm", vinylM2: 1, vinylProductId: "acm" }),
        line({ signType: "Van", productId: "noLength" }),
      ],
      [...products, noLength],
      { kerfMm: 3 },
    );
    expect(r.notes).toEqual([
      `"A-frame" has no material picked from your list, so its material isn't priced.`,
      `The vinyl on "Window" has no vinyl picked from your list, so it isn't priced.`,
      `ACM 3 mm white isn't sold by the roll, so the vinyl on "Panel" isn't priced.`,
      `Wrap film can't be priced: its price unit doesn't match how it's sold. Check it on the Materials page (rolls priced per roll need a roll length).`,
    ]);
    expect(r.materials).toEqual([{ qty: 1, unitPriceMinor: 9800 }]); // Window + Panel ACM share one sheet
  });
});
