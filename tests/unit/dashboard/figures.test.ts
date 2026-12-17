import { describe, expect, it } from "vitest";
import { brisbaneMonth, dashboardFigures, monthChange, monthName, previousMonth, weekOf, type DashboardInput } from "@/lib/dashboard/figures";

// Friday 11 Dec 2026, 9 am in Brisbane (UTC+10).
const now = new Date("2026-12-10T23:00:00Z");

function input(over: Partial<DashboardInput> = {}): DashboardInput {
  return { jobs: [], quotes: new Map(), sentProofJobIds: [], approvals: [], now, ...over };
}

describe("weekOf", () => {
  it("runs Monday to Sunday", () => {
    expect(weekOf("2026-12-11")).toEqual({ start: "2026-12-07", end: "2026-12-13" });
  });
  it("keeps Monday and Sunday in their own week", () => {
    expect(weekOf("2026-12-07")).toEqual({ start: "2026-12-07", end: "2026-12-13" });
    expect(weekOf("2026-12-13")).toEqual({ start: "2026-12-07", end: "2026-12-13" });
  });
  it("crosses a month and year end", () => {
    expect(weekOf("2027-01-01")).toEqual({ start: "2026-12-28", end: "2027-01-03" });
  });
});

describe("months", () => {
  it("uses Brisbane time for the month", () => {
    // 30 Nov 15:00 UTC is 1 Dec 1 am in Brisbane.
    expect(brisbaneMonth("2026-11-30T15:00:00Z")).toBe("2026-12");
    expect(brisbaneMonth("2026-11-30T13:59:00Z")).toBe("2026-11");
  });
  it("steps back a month, including over a year end", () => {
    expect(previousMonth("2026-12")).toBe("2026-11");
    expect(previousMonth("2027-01")).toBe("2026-12");
  });
  it("names a month", () => {
    expect(monthName("2026-12")).toBe("December 2026");
  });
});

describe("dashboardFigures", () => {
  it("adds up quotes on jobs still in progress only", () => {
    const f = dashboardFigures(
      input({
        jobs: [
          { id: "a", status: "quoted", dueDate: null },
          { id: "b", status: "in_production", dueDate: null },
          { id: "c", status: "installed", dueDate: null },
          { id: "d", status: "invoiced", dueDate: null },
          { id: "e", status: "cancelled", dueDate: null },
          { id: "f", status: "enquiry", dueDate: null },
        ],
        quotes: new Map([
          ["a", { totalMinor: 110_000, complete: true }],
          ["b", { totalMinor: 255_050, complete: false }],
          ["c", { totalMinor: 99_900, complete: true }],
          ["d", { totalMinor: 50_000, complete: true }],
          ["e", { totalMinor: 70_000, complete: true }],
        ]),
      }),
    );
    expect(f.workInProgressMinor).toBe(365_050);
    expect(f.workInProgressJobs).toBe(2);
    expect(f.workInProgressUnpriced).toBe(1);
    expect(f.quotesWaiting).toBe(1);
  });

  it("counts sent proofs on open jobs", () => {
    const f = dashboardFigures(
      input({
        jobs: [
          { id: "a", status: "proofing", dueDate: null },
          { id: "b", status: "cancelled", dueDate: null },
        ],
        sentProofJobIds: ["a", "a", "b", "gone"],
      }),
    );
    expect(f.proofsWaiting).toBe(2);
  });

  it("counts installs booked this Monday to Sunday that aren't installed, and overdue jobs", () => {
    const f = dashboardFigures(
      input({
        jobs: [
          { id: "mon", status: "in_production", dueDate: "2026-12-07", installDate: "2026-12-07" },
          { id: "sun", status: "approved", dueDate: "2026-12-13", installDate: "2026-12-13" },
          { id: "next", status: "approved", dueDate: "2026-12-14", installDate: "2026-12-14" },
          { id: "lastSun", status: "approved", dueDate: "2026-12-06", installDate: "2026-12-06" },
          { id: "done", status: "installed", dueDate: "2026-12-09", installDate: "2026-12-09" },
          { id: "dueOnly", status: "approved", dueDate: "2026-12-10" },
          { id: "none", status: "approved", dueDate: null },
        ],
      }),
    );
    expect(f.installsThisWeek).toBe(2);
    expect(f.week).toEqual({ start: "2026-12-07", end: "2026-12-13" });
    // Mon 7th, Sun 6th and Thu 10th are before today (Fri 11th); the installed one doesn't count.
    expect(f.overdue).toBe(3);
  });

  it("adds approved $ to the month of each job's first approval, in Brisbane time", () => {
    const f = dashboardFigures(
      input({
        jobs: [
          { id: "a", status: "approved", dueDate: null },
          { id: "b", status: "in_production", dueDate: null },
          { id: "c", status: "invoiced", dueDate: null },
          { id: "d", status: "cancelled", dueDate: null },
          { id: "e", status: "approved", dueDate: null },
        ],
        quotes: new Map([
          ["a", { totalMinor: 100_000, complete: true }],
          ["b", { totalMinor: 40_000, complete: true }],
          ["c", { totalMinor: 25_000, complete: true }],
          ["d", { totalMinor: 90_000, complete: true }],
          ["e", { totalMinor: 10_000, complete: true }],
        ]),
        approvals: [
          { jobId: "a", at: "2026-12-02T00:00:00Z" },
          // Rev B approved later on the same job: still counted once, in Nov.
          { jobId: "b", at: "2026-12-05T00:00:00Z" },
          { jobId: "b", at: "2026-11-20T00:00:00Z" },
          // 1 Dec 1 am Brisbane = December.
          { jobId: "c", at: "2026-11-30T15:00:00Z" },
          { jobId: "d", at: "2026-12-03T00:00:00Z" },
          // October: neither month.
          { jobId: "e", at: "2026-10-15T00:00:00Z" },
        ],
      }),
    );
    expect(f.thisMonth).toEqual({ month: "2026-12", approvedMinor: 125_000, jobs: 2 });
    expect(f.lastMonth).toEqual({ month: "2026-11", approvedMinor: 40_000, jobs: 1 });
  });

  it("is all zeros for a new shop", () => {
    const f = dashboardFigures(input());
    expect(f.workInProgressMinor).toBe(0);
    expect(f.quotesWaiting + f.proofsWaiting + f.installsThisWeek + f.overdue).toBe(0);
    expect(f.thisMonth.approvedMinor).toBe(0);
  });
});

describe("monthChange", () => {
  const fmt = (minor: number) => `$${(minor / 100).toFixed(2)}`;
  it("says up, down or the same", () => {
    expect(monthChange(150_000, 100_000, fmt)).toBe("Up $500.00 on last month");
    expect(monthChange(100_000, 150_000, fmt)).toBe("Down $500.00 on last month");
    expect(monthChange(0, 0, fmt)).toBe("Same as last month");
  });
});
