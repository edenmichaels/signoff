import { describe, expect, it } from "vitest";
import { formatQty, productSize } from "@/lib/materials/format";

const none = { roll_width_mm: null, roll_length_m: null, sheet_w_mm: null, sheet_h_mm: null, length_mm: null };

describe("product size and quantities", () => {
  it("describes rolls, sheets and lengths", () => {
    expect(productSize({ ...none, roll_width_mm: 1220, roll_length_m: 50 })).toBe("1,220 mm × 50 m roll");
    expect(productSize({ ...none, sheet_w_mm: 2440, sheet_h_mm: 1220 })).toBe("2,440 × 1,220 mm sheet");
    expect(productSize({ ...none, length_mm: 6500 })).toBe("6,500 mm length");
    expect(productSize(none)).toBe("");
  });
  it("says quantities the way the shop would", () => {
    expect(formatQty(12.5, "lm")).toBe("12.5 m");
    expect(formatQty(1, "sheet")).toBe("1 sheet");
    expect(formatQty(3, "sheet")).toBe("3 sheets");
    expect(formatQty(4, "each")).toBe("4");
  });
});
