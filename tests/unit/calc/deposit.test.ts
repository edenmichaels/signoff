import { describe, expect, it } from "vitest";
import { depositMinor } from "@/lib/calc/deposit";

describe("deposit", () => {
  it("50% of $1,234.57 is $617.29 (617.285 rounds up)", () => {
    expect(depositMinor(123457, 50)).toBe(61729);
  });

  it("33% of $1,234.57 is $407.41", () => {
    expect(depositMinor(123457, 33)).toBe(40741); // 407.4081
  });

  it("0% means no deposit", () => {
    expect(depositMinor(123457, 0)).toBe(0);
  });

  it("100% is the whole total", () => {
    expect(depositMinor(123457, 100)).toBe(123457);
  });

  it("an empty quote has no deposit", () => {
    expect(depositMinor(0, 50)).toBe(0);
  });

  it("works on a real quote total: 25% of $453.97 is $113.49", () => {
    expect(depositMinor(45397, 25)).toBe(11349); // 113.4925
  });
});
