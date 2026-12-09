import { describe, expect, it } from "vitest";
import { chooseScale, scaleBarLengthMm, mmToPt, PDF_MAX_PT } from "@/lib/proofs/scale";

describe("filling the sheet", () => {
  it("a typical fascia fills at least 75% of the space, so it stays readable", () => {
    for (const [w, h] of [[2400, 600], [3600, 900], [1200, 600], [6000, 1200], [900, 600], [4800, 1200]]) {
      const area = { widthMm: 378, heightMm: 184 };
      const n = chooseScale({ widthMm: w, heightMm: h }, area);
      const fill = Math.max(w / n / area.widthMm, h / n / area.heightMm);
      expect(fill).toBeLessThanOrEqual(1);
      expect(fill).toBeGreaterThanOrEqual(0.75);
    }
  });
});

describe("drawing scale", () => {
  it("picks the biggest standard scale that fits the drawing area", () => {
    // 2400 x 600 sign in a 360 x 180 mm area: 1:10 gives 240 x 60 ✓
    expect(chooseScale({ widthMm: 2400, heightMm: 600 }, { widthMm: 360, heightMm: 180 })).toBe(7.5);
    // small sign fits 1:1
    expect(chooseScale({ widthMm: 200, heightMm: 100 }, { widthMm: 360, heightMm: 180 })).toBe(1);
    // 6000 x 1200 needs 1:20 (300 x 60)
    expect(chooseScale({ widthMm: 6000, heightMm: 1200 }, { widthMm: 360, heightMm: 180 })).toBe(20);
  });

  it("goes past the list for huge signs", () => {
    expect(chooseScale({ widthMm: 200_000, heightMm: 1000 }, { widthMm: 360, heightMm: 180 })).toBeGreaterThanOrEqual(556);
  });

  it("chooses a round scale-bar length", () => {
    // at 1:10, a 60 mm bar on paper = 600 mm real → round down to 500
    expect(scaleBarLengthMm(10, 60)).toBe(500);
    expect(scaleBarLengthMm(1, 60)).toBe(50);
    expect(scaleBarLengthMm(20, 60)).toBe(1000);
  });

  it("converts mm to PDF points exactly", () => {
    expect(mmToPt(25.4)).toBe(72);
    expect(mmToPt(2400)).toBeCloseTo(6803.15, 2);
    expect(PDF_MAX_PT).toBe(14400);
  });
});
