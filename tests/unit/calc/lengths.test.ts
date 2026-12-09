import { describe, expect, it } from "vitest";
import { lengthsNeeded } from "@/lib/calc/lengths";

describe("aluminium lengths", () => {
  it("packs cuts onto stock lengths with a saw kerf per cut", () => {
    // 4 × 1500 + 4 × 3 kerf = 6012 ≤ 6500 → 1 length
    expect(lengthsNeeded([{ lengthMm: 1500, qty: 4 }], { stockMm: 6500, kerfMm: 3 }).lengths).toBe(1);
  });
  it("the kerf can tip it over", () => {
    // 2 × 3250 = 6500 exactly, but with kerf 6506 > 6500 → 2 lengths
    expect(lengthsNeeded([{ lengthMm: 3250, qty: 2 }], { stockMm: 6500, kerfMm: 3 }).lengths).toBe(2);
    expect(lengthsNeeded([{ lengthMm: 3250, qty: 2 }], { stockMm: 6500, kerfMm: 0 }).lengths).toBe(1);
  });
  it("fits small cuts into the gaps (first-fit decreasing)", () => {
    // 4000, 4000, 2400, 2400 on 6500: 4000+2400 per length → 2 lengths
    expect(lengthsNeeded([{ lengthMm: 4000, qty: 2 }, { lengthMm: 2400, qty: 2 }], { stockMm: 6500, kerfMm: 3 }).lengths).toBe(2);
  });
  it("flags a cut longer than the stock", () => {
    expect(lengthsNeeded([{ lengthMm: 7000, qty: 1 }], { stockMm: 6500, kerfMm: 3 }).oversize).toEqual([7000]);
  });
});
