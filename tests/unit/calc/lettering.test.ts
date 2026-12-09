import { describe, expect, it } from "vitest";
import { cutVinylMetres } from "@/lib/calc/lettering";

describe("cut vinyl lettering from coverage %", () => {
  it("uses the share of the sign face, then the roll width", () => {
    // 2400 × 600 face, 25% covered = 0.36 m²; on 610 mm vinyl = 0.59 m → 0.6 m
    expect(cutVinylMetres({ widthMm: 2400, heightMm: 600, qty: 1 }, 25, { usableWidthMm: 610, wastePct: 0 })).toBe(0.6);
  });
  it("counts every sign and adds waste", () => {
    // 2 signs → 1.18 m, +15% = 1.357 → 1.4
    expect(cutVinylMetres({ widthMm: 2400, heightMm: 600, qty: 2 }, 25, { usableWidthMm: 610, wastePct: 15 })).toBe(1.4);
  });
});
