import { describe, expect, it } from "vitest";
import { effectiveDpi, dpiWarning } from "@/lib/proofs/dpi";

describe("artwork resolution at full size", () => {
  it("works out dots per inch at the printed size", () => {
    // 2400 mm = 94.49 in; 9449 px wide ≈ 100 dpi
    expect(effectiveDpi({ widthPx: 9449, heightPx: 2362 }, { widthMm: 2400, heightMm: 600 })).toBeCloseTo(100, 0);
  });

  it("uses the worse of the two directions", () => {
    expect(effectiveDpi({ widthPx: 9449, heightPx: 1000 }, { widthMm: 2400, heightMm: 600 })).toBeCloseTo(42.3, 1);
  });

  it("warns below 72 dpi", () => {
    expect(dpiWarning(71.9)).toMatch(/72 dpi/);
    expect(dpiWarning(72)).toBeNull();
    expect(dpiWarning(300)).toBeNull();
  });

  it("vector artwork never warns", () => {
    expect(dpiWarning(null)).toBeNull();
  });
});
