import { describe, expect, it } from "vitest";
import { quoteTotals } from "@/lib/calc/quote";

describe("quote totals", () => {
  it("shopfront panel: vinyl + ACM, 40% markup, 2.5 h labour, 10% GST", () => {
    const t = quoteTotals({
      materials: [
        { qty: 3.6, unitPriceMinor: 1250 }, // 3.6 lm cast vinyl at $12.50
        { qty: 1, unitPriceMinor: 9800 }, // one 2440 × 1220 ACM sheet at $98.00
      ],
      labourHours: 2.5,
      labourRateMinor: 8500, // $85/h
      markupPct: 40,
      taxRatePct: 10,
    });
    expect(t).toEqual({
      materialCostMinor: 14300,
      markupMinor: 5720,
      labourMinor: 21250,
      subtotalMinor: 41270,
      taxMinor: 4127,
      totalMinor: 45397, // $453.97
    });
  });

  it("rounds each step to the nearest cent", () => {
    const t = quoteTotals({
      materials: [{ qty: 2.4, unitPriceMinor: 1299 }], // $31.176 → $31.18
      labourHours: 0.75,
      labourRateMinor: 9250, // $69.375 → $69.38
      markupPct: 35, // $10.913 → $10.91
      taxRatePct: 10, // $111.47 → $11.15
    });
    expect(t.materialCostMinor).toBe(3118);
    expect(t.markupMinor).toBe(1091);
    expect(t.labourMinor).toBe(6938);
    expect(t.subtotalMinor).toBe(11147);
    expect(t.taxMinor).toBe(1115);
    expect(t.totalMinor).toBe(12262);
  });

  it("markup is not added to labour", () => {
    const t = quoteTotals({ materials: [], labourHours: 1, labourRateMinor: 8000, markupPct: 50, taxRatePct: 10 });
    expect(t.markupMinor).toBe(0);
    expect(t.totalMinor).toBe(8800);
  });

  it("no tax when the shop's rate is 0%", () => {
    const t = quoteTotals({ materials: [{ qty: 2, unitPriceMinor: 4500 }], labourHours: 0, labourRateMinor: 8500, markupPct: 0, taxRatePct: 0 });
    expect(t.taxMinor).toBe(0);
    expect(t.totalMinor).toBe(9000);
  });
});
