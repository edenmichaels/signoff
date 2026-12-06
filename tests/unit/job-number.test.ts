import { describe, expect, it } from "vitest";
import { formatJobNumber } from "@/lib/jobs/job-number";

describe("formatJobNumber", () => {
  it("pads to four digits", () => {
    expect(formatJobNumber("J", 2026, 1)).toBe("J-2026-0001");
    expect(formatJobNumber("J", 2026, 123)).toBe("J-2026-0123");
  });

  it("keeps going past 9999", () => {
    expect(formatJobNumber("J", 2026, 12345)).toBe("J-2026-12345");
  });
});
