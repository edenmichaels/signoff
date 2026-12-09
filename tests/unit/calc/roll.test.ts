import { describe, expect, it } from "vitest";
import { rollMaterial, roundUpTenth } from "@/lib/calc/roll";

describe("roll materials (vinyl, print media, laminate, films)", () => {
  it("rounds up to the next 0.1 m", () => {
    expect(roundUpTenth(1.01)).toBe(1.1);
    expect(roundUpTenth(1.1)).toBe(1.1);
    expect(roundUpTenth(0)).toBe(0);
  });

  it("a 2400 × 600 print on a 1370 roll runs 600 across, 2.4 m along... unless turning it is shorter", () => {
    // 2400 wide doesn't fit across 1370; turned, 600 fits across and it runs 2.4 m along.
    const r = rollMaterial([{ widthMm: 2400, heightMm: 600, qty: 1 }], { usableWidthMm: 1370, wastePct: 0 });
    expect(r.metres).toBe(2.4);
  });

  it("turns a piece when that uses less roll", () => {
    // 1000 × 400: across the roll as 1000 runs 0.4 m; that is the shorter way.
    const r = rollMaterial([{ widthMm: 1000, heightMm: 400, qty: 1 }], { usableWidthMm: 1370, wastePct: 0 });
    expect(r.metres).toBe(0.4);
  });

  it("fits pieces side by side across the roll", () => {
    // Two 600 × 300 side by side across 1220 = one 0.3 m row.
    const r = rollMaterial([{ widthMm: 600, heightMm: 300, qty: 2 }], { usableWidthMm: 1220, wastePct: 0 });
    expect(r.metres).toBe(0.3);
  });

  it("adds the waste % then rounds up to 0.1 m", () => {
    const r = rollMaterial([{ widthMm: 2400, heightMm: 600, qty: 1 }], { usableWidthMm: 1370, wastePct: 10 });
    expect(r.metres).toBe(2.7); // 2.64 → 2.7
  });

  it("panels a piece wider than the roll both ways", () => {
    // 3000 × 2000 on 1370: three 1000-wide... it takes ceil(2000/1370)=2 strips of 3 m, or ceil(3000/1370)=3 strips of 2 m. Use 6 m either way, pick the shorter.
    const r = rollMaterial([{ widthMm: 3000, heightMm: 2000, qty: 1 }], { usableWidthMm: 1370, wastePct: 0 });
    expect(r.metres).toBe(6);
    expect(r.panelled).toBe(true);
  });

  it("products sold by the roll round up to whole rolls", () => {
    const r = rollMaterial([{ widthMm: 2400, heightMm: 600, qty: 20 }], { usableWidthMm: 1370, wastePct: 0, rollLengthM: 25 });
    // 20 pieces of 600 × 2400 turned: two fit across 1370? 600+600=1200 ≤ 1370 → 10 rows × 2.4 = 24 m → 1 roll
    expect(r.metres).toBe(24);
    expect(r.rolls).toBe(1);
    const more = rollMaterial([{ widthMm: 2400, heightMm: 600, qty: 22 }], { usableWidthMm: 1370, wastePct: 0, rollLengthM: 25 });
    expect(more.rolls).toBe(2);
  });
});
