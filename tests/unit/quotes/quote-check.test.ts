import { describe, expect, it } from "vitest";
import { quoteCheck } from "@/lib/quotes/quote-check";

const base = { markupMinor: 4000, subtotalMinor: 17400, labourRateMinor: 9000, markupPct: 40 };

describe("quoteCheck", () => {
  it("gives markup as a % of the price before tax, to 1 decimal", () => {
    expect(quoteCheck(base).markupSharePct).toBe(23);
    expect(quoteCheck({ ...base, markupMinor: 1000, subtotalMinor: 3000 }).markupSharePct).toBe(33.3);
    expect(quoteCheck({ ...base, markupMinor: 2000, subtotalMinor: 3000 }).markupSharePct).toBe(66.7);
  });

  it("returns null when the price is 0", () => {
    expect(quoteCheck({ ...base, markupMinor: 0, subtotalMinor: 0 }).markupSharePct).toBeNull();
  });

  it("returns 0 when there is a price but no markup", () => {
    expect(quoteCheck({ ...base, markupMinor: 0, markupPct: 0 }).markupSharePct).toBe(0);
  });

  it("has no warnings when labour rate and markup are set", () => {
    expect(quoteCheck(base).warnings).toEqual([]);
  });

  it("warns when the labour rate is $0", () => {
    expect(quoteCheck({ ...base, labourRateMinor: 0 }).warnings).toEqual(["no-labour-rate"]);
  });

  it("warns when markup is 0%", () => {
    expect(quoteCheck({ ...base, markupPct: 0 }).warnings).toEqual(["no-markup"]);
  });

  it("gives both warnings in a fixed order", () => {
    expect(quoteCheck({ ...base, labourRateMinor: 0, markupPct: 0 }).warnings).toEqual(["no-labour-rate", "no-markup"]);
  });

  it("does not warn for a small but non-zero markup", () => {
    expect(quoteCheck({ ...base, markupPct: 0.5 }).warnings).toEqual([]);
  });
});
