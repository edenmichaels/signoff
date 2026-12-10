import { describe, expect, it } from "vitest";
import { formatMoney } from "@/lib/calc/money";
import { differenceText, quotedVsOrdered } from "@/lib/materials/quoted-vs-ordered";

const aud = (minor: number) => formatMoney(minor, "AUD");

describe("materials quoted vs ordered", () => {
  it("adds up ordered lines at their saved prices and compares with the quote", () => {
    // 2 sheets of ACM at $85.50 + 12.5 m of vinyl at $9.99/m = $171.00 + $124.88 (124.875 rounds up) = $295.88
    const r = quotedVsOrdered(28000, [
      { qty: 2, unitPriceMinor: 8550 },
      { qty: 12.5, unitPriceMinor: 999 },
    ]);
    expect(r).toEqual({ kind: "compare", quotedMinor: 28000, orderedMinor: 29588, diffMinor: 1588 });
  });
  it("shows a negative difference when ordering came in under the quote", () => {
    const r = quotedVsOrdered(20000, [{ qty: 1, unitPriceMinor: 15000 }]);
    expect(r).toEqual({ kind: "compare", quotedMinor: 20000, orderedMinor: 15000, diffMinor: -5000 });
  });
  it("still compares when the quote's material cost is $0", () => {
    expect(quotedVsOrdered(0, [{ qty: 3, unitPriceMinor: 100 }])).toEqual({ kind: "compare", quotedMinor: 0, orderedMinor: 300, diffMinor: 300 });
  });
  it("says what's missing when there's nothing to compare", () => {
    expect(quotedVsOrdered(null, [])).toEqual({ kind: "neither" });
    expect(quotedVsOrdered(null, [{ qty: 1, unitPriceMinor: 100 }])).toEqual({ kind: "no-quote" });
    expect(quotedVsOrdered(5000, [])).toEqual({ kind: "nothing-ordered", quotedMinor: 5000 });
  });
  it("words the difference plainly", () => {
    expect(differenceText(1588, aud)).toBe("$15.88 more than quoted");
    expect(differenceText(-5000, aud)).toBe("$50.00 under the quote");
    expect(differenceText(0, aud)).toBe("Same as the quote");
  });
});
