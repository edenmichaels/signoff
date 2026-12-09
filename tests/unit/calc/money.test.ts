import { describe, expect, it } from "vitest";
import { formatMoney, parseMoneyToMinor } from "@/lib/calc/money";

describe("money", () => {
  it("turns typed prices into whole cents", () => {
    expect(parseMoneyToMinor("12.99")).toBe(1299);
    expect(parseMoneyToMinor("$1,250.5")).toBe(125050);
    expect(parseMoneyToMinor("0.1")).toBe(10);
    expect(parseMoneyToMinor("7")).toBe(700);
    expect(parseMoneyToMinor("abc")).toBeNull();
    expect(parseMoneyToMinor("-3")).toBeNull();
  });
  it("shows cents as money in the shop's currency", () => {
    expect(formatMoney(125050, "AUD")).toBe("$1,250.50");
  });
});
