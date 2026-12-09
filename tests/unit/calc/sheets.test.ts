import { describe, expect, it } from "vitest";
import { sheetsNeeded } from "@/lib/calc/sheets";

const sheet = { widthMm: 2440, heightMm: 1220 };

describe("sheet materials (ACM, acrylic, corflute…)", () => {
  it("two 1300 × 900 pieces on 2440 × 1220 sheets = 2 sheets", () => {
    expect(sheetsNeeded([{ widthMm: 1300, heightMm: 900, qty: 2 }], sheet).sheets).toBe(2);
  });
  it("counts by fit, not by area", () => {
    // Area says 1 sheet (2 × 1.17 m² < 2.98 m²) but they don't fit together.
    const areaGuess = Math.ceil((2 * 1300 * 900) / (2440 * 1220));
    expect(areaGuess).toBe(1);
    expect(sheetsNeeded([{ widthMm: 1300, heightMm: 900, qty: 2 }], sheet).sheets).toBe(2);
  });
  it("turns pieces 90° when that fits", () => {
    // Four 1200 × 600 fit on one sheet when turned upright (4 × 600 = 2400 across).
    expect(sheetsNeeded([{ widthMm: 1200, heightMm: 600, qty: 4 }], sheet).sheets).toBe(1);
  });
  it("mixes sizes", () => {
    expect(sheetsNeeded([{ widthMm: 2400, heightMm: 600, qty: 1 }, { widthMm: 1200, heightMm: 600, qty: 2 }], sheet).sheets).toBe(1);
  });
  it("flags a piece bigger than the sheet", () => {
    const r = sheetsNeeded([{ widthMm: 3000, heightMm: 1500, qty: 1 }], sheet);
    expect(r.oversize).toEqual([{ widthMm: 3000, heightMm: 1500 }]);
  });
});
