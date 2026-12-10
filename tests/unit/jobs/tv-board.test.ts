import { describe, expect, it } from "vitest";
import type { JobStatus } from "@/lib/jobs/status";
import { brisbaneClock, tvBoard, tvDueLabel } from "@/lib/jobs/tv-board";

const job = (jobNumber: string, status: JobStatus, dueDate: string | null) => ({ jobNumber, status, dueDate });
const TODAY = "2026-12-11"; // a Friday

describe("TV board columns", () => {
  it("lists every in-production job, soonest due first, no date last", () => {
    const { inProduction } = tvBoard(
      [job("J-0003", "in_production", null), job("J-0001", "in_production", "2027-01-20"), job("J-0002", "in_production", "2026-12-09"), job("J-0004", "approved", "2026-12-12")],
      TODAY,
    );
    expect(inProduction.map((j) => j.jobNumber)).toEqual(["J-0002", "J-0001", "J-0003"]);
    expect(inProduction.map((j) => j.overdue)).toEqual([true, false, false]);
  });

  it("due this week: overdue and the next 7 days, not installed and not already in production", () => {
    const { dueThisWeek } = tvBoard(
      [
        job("J-0001", "approved", "2026-12-17"), // today + 6: in
        job("J-0002", "proofing", "2026-12-18"), // today + 7: out
        job("J-0003", "quoted", "2026-12-01"), // overdue: in
        job("J-0004", "installed", "2026-12-12"), // installed: out
        job("J-0005", "invoiced", "2026-12-12"),
        job("J-0006", "cancelled", "2026-12-12"),
        job("J-0007", "in_production", "2026-12-12"), // shows in the other column instead
        job("J-0008", "enquiry", null), // no date: out
        job("J-0009", "approved", TODAY),
      ],
      TODAY,
    );
    expect(dueThisWeek.map((j) => j.jobNumber)).toEqual(["J-0003", "J-0009", "J-0001"]);
    expect(dueThisWeek.map((j) => j.overdue)).toEqual([true, false, false]);
  });

  it("keeps job-number order when due dates match and passes other fields through", () => {
    const { dueThisWeek } = tvBoard([{ ...job("J-0010", "approved", TODAY), title: "Shopfront" }, { ...job("J-0009", "approved", TODAY), title: "Van" }], TODAY);
    expect(dueThisWeek.map((j) => [j.jobNumber, j.title, j.dueLabel])).toEqual([
      ["J-0009", "Van", "Today"],
      ["J-0010", "Shopfront", "Today"],
    ]);
  });
});

describe("tvDueLabel", () => {
  it("says Today, Tomorrow, a short date, or No date", () => {
    expect(tvDueLabel(TODAY, TODAY)).toBe("Today");
    expect(tvDueLabel("2026-12-12", TODAY)).toBe("Tomorrow");
    expect(tvDueLabel("2026-12-15", TODAY)).toBe("Tue 15 Dec");
    expect(tvDueLabel("2026-12-09", TODAY)).toBe("Wed 9 Dec");
    expect(tvDueLabel(null, TODAY)).toBe("No date");
    expect(tvDueLabel("soon", TODAY)).toBe("No date");
  });
});

describe("brisbaneClock", () => {
  it("shows Brisbane time (UTC+10, no daylight saving) in 12-hour form", () => {
    expect(brisbaneClock(new Date("2026-12-10T21:42:00Z"))).toBe("7:42 am");
    expect(brisbaneClock(new Date("2026-12-11T03:05:00Z"))).toBe("1:05 pm");
  });
});
