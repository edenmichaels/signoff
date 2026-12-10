import { describe, expect, it } from "vitest";
import { dueFlag, todayInBrisbane } from "@/lib/jobs/due";

const today = "2026-12-11";

describe("dueFlag", () => {
  it("flags a past due date as overdue", () => {
    expect(dueFlag("2026-12-10", "in_production", today)).toBe("overdue");
    expect(dueFlag("2025-01-01", "quoted", today)).toBe("overdue");
  });

  it("flags today, tomorrow and the day after as due soon", () => {
    expect(dueFlag("2026-12-11", "approved", today)).toBe("due_soon");
    expect(dueFlag("2026-12-12", "approved", today)).toBe("due_soon");
    expect(dueFlag("2026-12-13", "approved", today)).toBe("due_soon");
  });

  it("does not flag three or more days away", () => {
    expect(dueFlag("2026-12-14", "approved", today)).toBeNull();
  });

  it("counts across month and year ends", () => {
    expect(dueFlag("2027-01-01", "enquiry", "2026-12-31")).toBe("due_soon");
    expect(dueFlag("2026-12-31", "enquiry", "2027-01-01")).toBe("overdue");
  });

  it("never flags finished or cancelled jobs, or jobs with no date", () => {
    for (const s of ["installed", "invoiced", "cancelled"] as const) {
      expect(dueFlag("2026-12-01", s, today)).toBeNull();
    }
    expect(dueFlag(null, "in_production", today)).toBeNull();
    expect(dueFlag("not a date", "in_production", today)).toBeNull();
  });
});

describe("todayInBrisbane", () => {
  it("uses Brisbane's date, not UTC's", () => {
    // 13:59 UTC is 23:59 in Brisbane (UTC+10, no daylight saving); 14:00 UTC is midnight.
    expect(todayInBrisbane(new Date("2026-12-10T13:59:00Z"))).toBe("2026-12-10");
    expect(todayInBrisbane(new Date("2026-12-10T14:00:00Z"))).toBe("2026-12-11");
  });

  it("puts a job due today in Brisbane as due soon even while UTC is still on yesterday", () => {
    const t = todayInBrisbane(new Date("2026-12-10T15:00:00Z"));
    expect(dueFlag("2026-12-10", "approved", t)).toBe("overdue");
    expect(dueFlag("2026-12-11", "approved", t)).toBe("due_soon");
  });
});
