import { describe, expect, it } from "vitest";
import { fromMm, toMm, formatLength } from "@/lib/calc/units";

describe("units (everything is stored in mm)", () => {
  it("converts inches to mm and back", () => {
    expect(toMm(1, "in")).toBe(25.4);
    expect(toMm(96, "in")).toBeCloseTo(2438.4);
    expect(fromMm(2438.4, "in")).toBeCloseTo(96);
  });

  it("leaves mm alone", () => {
    expect(toMm(2400, "mm")).toBe(2400);
    expect(fromMm(600, "mm")).toBe(600);
  });

  it("formats lengths for the shop's units", () => {
    expect(formatLength(2400, "mm")).toBe("2400 mm");
    expect(formatLength(609.6, "in")).toBe('24"');
    expect(formatLength(615, "in")).toBe('24.21"');
  });
});
