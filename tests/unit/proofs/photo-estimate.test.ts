import { describe, expect, it } from "vitest";
import { boxFromCorners, distancePx, estimateSignSize, formatEstimate, parseWidthMm, REFERENCE_PRESETS, roundTo10 } from "@/lib/proofs/photo-estimate";

describe("size from a photo", () => {
  it("scales the box by the reference line: door 820 mm drawn 205 px → 4 mm per px", () => {
    // Door line 205 px long, box 600 × 150 px → 2400 × 600 mm
    const size = estimateSignSize({ reference: [{ x: 100, y: 500 }, { x: 305, y: 500 }], referenceMm: 820, box: { x: 50, y: 40, width: 600, height: 150 } });
    expect(size).toEqual({ widthMm: 2400, heightMm: 600 });
    expect(formatEstimate(size!)).toBe("About 2400 × 600 mm (estimate)");
  });

  it("works with a sloping reference line (3-4-5 triangle)", () => {
    // Line 300 × 400 px = 500 px long for an A4 297 mm side → 0.594 mm/px; box 1000 × 250 px → 594 → 590, 148.5 → 150
    const size = estimateSignSize({ reference: [{ x: 0, y: 0 }, { x: 300, y: 400 }], referenceMm: 297, box: { x: 0, y: 0, width: 1000, height: 250 } });
    expect(size).toEqual({ widthMm: 590, heightMm: 150 });
  });

  it("rounds to the nearest 10 mm", () => {
    expect(roundTo10(2404)).toBe(2400);
    expect(roundTo10(2405)).toBe(2410);
    expect(roundTo10(596)).toBe(600);
  });

  it("gives no answer for a reference line that is too short or a zero width", () => {
    const box = { x: 0, y: 0, width: 100, height: 50 };
    expect(estimateSignSize({ reference: [{ x: 0, y: 0 }, { x: 5, y: 0 }], referenceMm: 820, box })).toBeNull();
    expect(estimateSignSize({ reference: [{ x: 0, y: 0 }, { x: 200, y: 0 }], referenceMm: 0, box })).toBeNull();
  });

  it("gives no answer for a box that rounds to nothing", () => {
    expect(estimateSignSize({ reference: [{ x: 0, y: 0 }, { x: 820, y: 0 }], referenceMm: 820, box: { x: 0, y: 0, width: 300, height: 2 } })).toBeNull();
  });

  it("builds the same box whichever way it was dragged", () => {
    expect(boxFromCorners({ x: 300, y: 200 }, { x: 100, y: 50 })).toEqual({ x: 100, y: 50, width: 200, height: 150 });
    expect(distancePx({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });

  it("reads a typed custom width", () => {
    expect(parseWidthMm("900")).toBe(900);
    expect(parseWidthMm(" 1200 mm ")).toBe(1200);
    expect(parseWidthMm("0")).toBeNull();
    expect(parseWidthMm("-5")).toBeNull();
    expect(parseWidthMm("abc")).toBeNull();
    expect(parseWidthMm("")).toBeNull();
  });

  it("has the standard quick-pick widths", () => {
    expect(REFERENCE_PRESETS.map((p) => p.mm)).toEqual([820, 230, 297]);
  });
});
