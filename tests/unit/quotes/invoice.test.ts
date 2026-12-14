import { describe, expect, it } from "vitest";
import { invoiceRow } from "@/lib/quotes/invoice";

describe("ready to invoice", () => {
  it("uses the accepted quote total, less the deposit paid: $457.82 - $228.91 = $228.91", () => {
    expect(invoiceRow({ jobId: "j", accepted: { totalMinor: 45782 }, today: { totalMinor: 50000, complete: true }, depositPaidMinor: 22891 })).toEqual({
      jobId: "j",
      totalMinor: 45782,
      depositPaidMinor: 22891,
      balanceMinor: 22891,
      basis: "accepted",
      unpriced: false,
    });
  });

  it("falls back to today's total and flags anything unpriced", () => {
    const row = invoiceRow({ jobId: "j", accepted: null, today: { totalMinor: 19800, complete: false }, depositPaidMinor: null });
    expect(row).toMatchObject({ totalMinor: 19800, balanceMinor: 19800, basis: "today", unpriced: true });
  });

  it("has no amount when the job has no quote", () => {
    expect(invoiceRow({ jobId: "j", accepted: null, today: null, depositPaidMinor: 5000 })).toMatchObject({ totalMinor: null, balanceMinor: null, basis: "none" });
  });
});
