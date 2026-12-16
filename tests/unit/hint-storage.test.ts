import { describe, expect, it } from "vitest";
import {
  HINT_KEY_PREFIX,
  clearHiddenHints,
  getHintStorage,
  hideHint,
  hintKey,
  isHintHidden,
  setShowAllTips,
  showsAllTips,
} from "@/lib/hint-storage";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    data,
  };
}

const broken = {
  length: 1,
  key: () => {
    throw new Error("blocked");
  },
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("quota");
  },
  removeItem: () => {
    throw new Error("blocked");
  },
};

describe("hint bar storage", () => {
  it("names keys per page id", () => {
    expect(hintKey("jobs")).toBe("signoff:hint-hidden:jobs");
    expect(hintKey("jobs").startsWith(HINT_KEY_PREFIX)).toBe(true);
  });

  it("remembers a hidden bar for that page only", () => {
    const s = memoryStorage();
    expect(isHintHidden(s, "jobs")).toBe(false);
    expect(hideHint(s, "jobs")).toBe(true);
    expect(isHintHidden(s, "jobs")).toBe(true);
    expect(isHintHidden(s, "customers")).toBe(false);
  });

  it("clears only hint keys when showing tips again", () => {
    const s = memoryStorage({ other: "keep" });
    hideHint(s, "jobs");
    hideHint(s, "materials");
    expect(clearHiddenHints(s)).toBe(2);
    expect(isHintHidden(s, "jobs")).toBe(false);
    expect(s.data.get("other")).toBe("keep");
  });

  it("shows the bar and never throws when storage is missing or blocked", () => {
    expect(isHintHidden(null, "jobs")).toBe(false);
    expect(hideHint(null, "jobs")).toBe(false);
    expect(clearHiddenHints(null)).toBe(0);
    expect(isHintHidden(broken, "jobs")).toBe(false);
    expect(hideHint(broken, "jobs")).toBe(false);
    expect(clearHiddenHints(broken)).toBe(0);
  });

  it("has no storage on the server", () => {
    expect(getHintStorage()).toBeNull();
  });

  it("shows only the key ? tips until the person turns all tips on", () => {
    const s = memoryStorage();
    expect(showsAllTips(s)).toBe(false);
    expect(setShowAllTips(s, true)).toBe(true);
    expect(showsAllTips(s)).toBe(true);
    expect(setShowAllTips(s, false)).toBe(true);
    expect(showsAllTips(s)).toBe(false);
  });

  it("keeps the all-tips choice when page tips are shown again", () => {
    const s = memoryStorage();
    setShowAllTips(s, true);
    hideHint(s, "jobs");
    expect(clearHiddenHints(s)).toBe(1);
    expect(showsAllTips(s)).toBe(true);
  });

  it("falls back to key tips only when storage is missing or blocked", () => {
    expect(showsAllTips(null)).toBe(false);
    expect(setShowAllTips(null, true)).toBe(false);
    expect(showsAllTips(broken)).toBe(false);
    expect(setShowAllTips(broken, true)).toBe(false);
  });
});
