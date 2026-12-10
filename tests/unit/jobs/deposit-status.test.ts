import { describe, expect, it } from "vitest";
import { isWaitingForDeposit } from "@/lib/jobs/deposit-status";

const job = { status: "approved" as const, quoteTotalMinor: 45782, depositPercent: 50, depositPaidAt: null };

describe("waiting for deposit", () => {
  it("an approved job with a $457.82 quote, 50% deposit and nothing paid is waiting", () => {
    expect(isWaitingForDeposit(job)).toBe(true);
  });

  it("in production counts too", () => {
    expect(isWaitingForDeposit({ ...job, status: "in_production" })).toBe(true);
  });

  it("other columns don't show it", () => {
    for (const status of ["enquiry", "quoted", "proofing", "installed", "invoiced", "cancelled"] as const) {
      expect(isWaitingForDeposit({ ...job, status })).toBe(false);
    }
  });

  it("not once the deposit is paid", () => {
    expect(isWaitingForDeposit({ ...job, depositPaidAt: "2026-12-10T02:00:00Z" })).toBe(false);
  });

  it("not when the shop doesn't ask for a deposit (0%)", () => {
    expect(isWaitingForDeposit({ ...job, depositPercent: 0 })).toBe(false);
  });

  it("not when there's no quote, or the quote is $0", () => {
    expect(isWaitingForDeposit({ ...job, quoteTotalMinor: null })).toBe(false);
    expect(isWaitingForDeposit({ ...job, quoteTotalMinor: 0 })).toBe(false);
  });
});
