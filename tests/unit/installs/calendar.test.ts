import { describe, expect, it } from "vitest";
import {
  addMonths,
  dayLabel,
  installDateSchema,
  isIsoDate,
  longDayLabel,
  mondayOf,
  monthFromParam,
  monthGrid,
  monthLabel,
  weekDays,
  weekLabel,
  weekStartFromParam,
} from "@/lib/installs/calendar";

describe("Brisbane weeks (Monday to Sunday)", () => {
  it("finds the Monday for every day of the week", () => {
    expect(mondayOf("2026-12-14")).toBe("2026-12-14"); // Monday
    expect(mondayOf("2026-12-11")).toBe("2026-12-07"); // Friday
    expect(mondayOf("2026-12-13")).toBe("2026-12-07"); // Sunday belongs to the week before
    expect(mondayOf("2027-01-02")).toBe("2026-12-28"); // across a year end
  });

  it("uses Brisbane's day, not UTC: Sunday 11 pm UTC is already Monday in Brisbane", () => {
    expect(weekStartFromParam(undefined, new Date("2026-12-13T23:00:00Z"))).toBe("2026-12-14");
    expect(weekStartFromParam(undefined, new Date("2026-12-13T13:59:00Z"))).toBe("2026-12-07"); // 11:59 pm Sunday in Brisbane
  });

  it("reads ?week= and snaps it to its Monday; a bad value means this week", () => {
    const now = new Date("2026-12-11T02:00:00Z");
    expect(weekStartFromParam("2026-12-17", now)).toBe("2026-12-14");
    expect(weekStartFromParam("2026-02-30", now)).toBe("2026-12-07");
    expect(weekStartFromParam("junk", now)).toBe("2026-12-07");
    expect(weekStartFromParam(["2026-12-17"], now)).toBe("2026-12-07");
  });

  it("lists the 7 days, crossing a month end", () => {
    expect(weekDays("2026-12-28")).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
  });

  it("labels the week", () => {
    expect(weekLabel("2026-12-14")).toBe("14 – 20 Dec 2026");
    expect(weekLabel("2026-11-30")).toBe("30 Nov – 6 Dec 2026");
    expect(weekLabel("2026-12-28")).toBe("28 Dec 2026 – 3 Jan 2027");
  });
});

describe("month grid", () => {
  it("covers December 2026 in whole Monday weeks", () => {
    const grid = monthGrid("2026-12"); // 1 Dec is a Tuesday, 31 Dec a Thursday
    expect(grid).toHaveLength(5);
    expect(grid[0][0]).toEqual({ date: "2026-11-30", inMonth: false });
    expect(grid[0][1]).toEqual({ date: "2026-12-01", inMonth: true });
    expect(grid[4][3]).toEqual({ date: "2026-12-31", inMonth: true });
    expect(grid[4][6]).toEqual({ date: "2027-01-03", inMonth: false });
    expect(grid.every((w) => w.length === 7)).toBe(true);
  });

  it("handles a month starting on Monday and a 6-week month", () => {
    expect(monthGrid("2027-02")[0][0].date).toBe("2027-02-01"); // February 2027 starts on a Monday
    expect(monthGrid("2027-02")).toHaveLength(4);
    expect(monthGrid("2027-08")).toHaveLength(6); // starts Sunday, 31 days
    expect(monthGrid("2028-02").flat().filter((d) => d.inMonth)).toHaveLength(29); // leap year
  });

  it("reads ?month= and steps months across a year end", () => {
    const now = new Date("2026-12-31T15:00:00Z"); // 1 Jan 2027 in Brisbane
    expect(monthFromParam(undefined, now)).toBe("2027-01");
    expect(monthFromParam("2026-13", now)).toBe("2027-01");
    expect(monthFromParam("2026-11", now)).toBe("2026-11");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
    expect(monthLabel("2026-12")).toBe("December 2026");
  });
});

describe("dates", () => {
  it("only accepts real days", () => {
    expect(isIsoDate("2028-02-29")).toBe(true);
    expect(isIsoDate("2027-02-29")).toBe(false);
    expect(isIsoDate("14/12/2026")).toBe(false);
  });

  it("labels days", () => {
    expect(dayLabel("2026-12-14")).toBe("Mon 14 Dec");
    expect(longDayLabel("2026-12-14")).toBe("Monday 14 December");
  });

  it("booking form: a date, or empty to clear", () => {
    expect(installDateSchema.parse("2026-12-14")).toBe("2026-12-14");
    expect(installDateSchema.parse("")).toBeNull();
    expect(installDateSchema.safeParse("2026-02-30").success).toBe(false);
    expect(installDateSchema.safeParse("1999-12-31").success).toBe(false);
  });
});
