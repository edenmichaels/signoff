import { describe, expect, it } from "vitest";
import { DEFAULT_INSTALL_CHECKLIST, checklistItems, finishBlockers, tickItem } from "@/lib/installs/checklist";

describe("install checklist", () => {
  it("starts from the default list when nothing is saved", () => {
    const items = checklistItems(null);
    expect(items).toHaveLength(DEFAULT_INSTALL_CHECKLIST.length);
    expect(items.every((i) => !i.done)).toBe(true);
    expect(checklistItems([])).toHaveLength(DEFAULT_INSTALL_CHECKLIST.length);
  });

  it("keeps a saved list", () => {
    const saved = [{ label: "Custom", done: true, done_at: "2026-12-14T00:00:00.000Z" }];
    expect(checklistItems(saved)).toEqual(saved);
  });

  it("ticks with a time and unticks without one", () => {
    const now = new Date("2026-12-14T03:00:00Z");
    const ticked = tickItem(checklistItems(null), 1, true, now);
    expect(ticked[1]).toEqual({ label: "Sign is level and secure", done: true, done_at: "2026-12-14T03:00:00.000Z" });
    expect(tickItem(ticked, 1, false, now)[1].done_at).toBeNull();
    expect(() => tickItem(ticked, 99, true, now)).toThrow("wasn't found");
  });

  it("says what's left before the install can be finished", () => {
    const items = checklistItems(null);
    expect(finishBlockers(items, 0)).toEqual(["Tick the last 6 items on the checklist.", "Take at least one After photo."]);
    const allButOne = items.map((i, n) => ({ ...i, done: n > 0 }));
    expect(finishBlockers(allButOne, 2)).toEqual(["Tick the last item on the checklist."]);
    expect(finishBlockers(items.map((i) => ({ ...i, done: true })), 1)).toEqual([]);
  });
});
