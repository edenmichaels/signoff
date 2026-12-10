import { describe, expect, it } from "vitest";
import { columnTotal, isWaitingOnCustomer, todayCounts, todayLine, type TodayJob } from "@/lib/jobs/board-summary";

const today = "2026-12-11";
const job = (over: Partial<TodayJob>): TodayJob => ({ status: "in_production", dueDate: null, proofSent: false, ...over });

describe("todayCounts", () => {
  it("counts due today, overdue and waiting on customers", () => {
    const counts = todayCounts(
      [
        job({ dueDate: "2026-12-11" }),
        job({ dueDate: "2026-12-11", status: "approved" }),
        job({ dueDate: "2026-12-10" }),
        job({ dueDate: "2026-12-12" }), // due soon, not today
        job({ status: "quoted" }),
        job({ status: "proofing", proofSent: true, dueDate: "2026-12-01" }),
        job({ status: "proofing", proofSent: false }), // still being drawn
      ],
      today,
    );
    expect(counts).toEqual({ dueToday: 2, overdue: 2, waitingOnCustomer: 2 });
  });

  it("ignores due dates on finished or cancelled jobs", () => {
    const counts = todayCounts(
      [job({ status: "installed", dueDate: "2026-12-01" }), job({ status: "invoiced", dueDate: today }), job({ status: "cancelled", dueDate: today })],
      today,
    );
    expect(counts).toEqual({ dueToday: 0, overdue: 0, waitingOnCustomer: 0 });
  });
});

describe("isWaitingOnCustomer", () => {
  it("is true for quoted jobs and proofs that are out", () => {
    expect(isWaitingOnCustomer({ status: "quoted", proofSent: false })).toBe(true);
    expect(isWaitingOnCustomer({ status: "proofing", proofSent: true })).toBe(true);
    expect(isWaitingOnCustomer({ status: "proofing", proofSent: false })).toBe(false);
    expect(isWaitingOnCustomer({ status: "approved", proofSent: true })).toBe(false);
  });
});

describe("todayLine", () => {
  it("joins the parts with a dot", () => {
    expect(todayLine({ dueToday: 3, overdue: 2, waitingOnCustomer: 4 })).toBe("3 due today · 2 overdue · 4 waiting on customers");
  });
  it("leaves out zeros and says one customer", () => {
    expect(todayLine({ dueToday: 0, overdue: 1, waitingOnCustomer: 1 })).toBe("1 overdue · 1 waiting on a customer");
  });
  it("says so when there's nothing", () => {
    expect(todayLine({ dueToday: 0, overdue: 0, waitingOnCustomer: 0 })).toBe("Nothing due or overdue today");
  });
});

describe("columnTotal", () => {
  it("adds up quote totals in cents and skips jobs with no quote", () => {
    expect(
      columnTotal([
        { quoteTotalMinor: 123_400, quoteComplete: true },
        { quoteTotalMinor: null, quoteComplete: true },
        { quoteTotalMinor: 1_110_650, quoteComplete: true },
      ]),
    ).toEqual({ totalMinor: 1_234_050, priced: 2, complete: true });
  });
  it("flags a column where a quote couldn't be fully priced", () => {
    expect(columnTotal([{ quoteTotalMinor: 5000, quoteComplete: false }]).complete).toBe(false);
  });
  it("is zero with nothing priced", () => {
    expect(columnTotal([])).toEqual({ totalMinor: 0, priced: 0, complete: true });
  });
});
