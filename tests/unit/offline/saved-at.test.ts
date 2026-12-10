import { describe, expect, it } from "vitest";
import { formatClock, formatSavedAt, offlineBarText, parseSavedAt } from "@/lib/offline/saved-at";

const now = new Date(2026, 11, 11, 15, 0);

describe("formatClock", () => {
  it("uses am/pm without a leading zero", () => {
    expect(formatClock(new Date(2026, 11, 11, 7, 42))).toBe("7:42 am");
    expect(formatClock(new Date(2026, 11, 11, 0, 5))).toBe("12:05 am");
    expect(formatClock(new Date(2026, 11, 11, 12, 0))).toBe("12:00 pm");
    expect(formatClock(new Date(2026, 11, 11, 23, 9))).toBe("11:09 pm");
  });
});

describe("formatSavedAt", () => {
  it("shows only the time for today", () => {
    expect(formatSavedAt(new Date(2026, 11, 11, 7, 42), now)).toBe("7:42 am");
  });
  it("adds the day for an older copy", () => {
    expect(formatSavedAt(new Date(2026, 11, 9, 7, 42), now)).toBe("Wed 9 Dec, 7:42 am");
    expect(formatSavedAt(new Date(2025, 11, 11, 7, 42), now)).toBe("Thu 11 Dec, 7:42 am");
  });
});

describe("parseSavedAt", () => {
  it("reads an ISO time and rejects junk", () => {
    expect(parseSavedAt("2026-12-11T07:42:00.000Z")?.toISOString()).toBe("2026-12-11T07:42:00.000Z");
    expect(parseSavedAt("nope")).toBeNull();
    expect(parseSavedAt(null)).toBeNull();
    expect(parseSavedAt("")).toBeNull();
  });
});

describe("offlineBarText", () => {
  const savedAt = new Date(2026, 11, 11, 7, 42);
  it("says nothing when online and live", () => {
    expect(offlineBarText({ online: true, fromCache: false, savedAt, now })).toBeNull();
  });
  it("matches the brief when offline", () => {
    expect(offlineBarText({ online: false, fromCache: true, savedAt, now })).toBe("Offline: showing what was saved at 7:42 am");
    expect(offlineBarText({ online: false, fromCache: false, savedAt, now })).toBe("Offline: showing what was saved at 7:42 am");
  });
  it("calls it weak signal when the phone thinks it's online but got the saved copy", () => {
    expect(offlineBarText({ online: true, fromCache: true, savedAt, now })).toBe("Weak signal: showing what was saved at 7:42 am");
  });
  it("copes with an unknown time", () => {
    expect(offlineBarText({ online: false, fromCache: true, savedAt: null, now })).toBe("Offline: showing the last saved copy");
  });
});
