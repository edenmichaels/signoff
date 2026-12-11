import { describe, expect, it } from "vitest";
import { THEME_CHANGED_EVENT, THEME_INIT_SCRIPT, THEME_STORAGE_KEY, isAlwaysLightPath, parseThemeChoice, resolveTheme } from "@/lib/theme";

describe("parseThemeChoice", () => {
  it("keeps the three real choices", () => {
    expect(parseThemeChoice("light")).toBe("light");
    expect(parseThemeChoice("dark")).toBe("dark");
    expect(parseThemeChoice("system")).toBe("system");
  });

  it("falls back to Match my device", () => {
    for (const v of [null, undefined, "", "DARK", "blue", 1]) expect(parseThemeChoice(v)).toBe("system");
  });
});

describe("resolveTheme", () => {
  it("follows the device for Match my device", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  it("uses the person's choice over the device", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("keeps the customer approval page light", () => {
    expect(isAlwaysLightPath("/a/abc123")).toBe(true);
    expect(isAlwaysLightPath("/jobs")).toBe(false);
    expect(isAlwaysLightPath("/about")).toBe(false);
    expect(resolveTheme("dark", true, "/a/abc123")).toBe("light");
    expect(resolveTheme("dark", false, "/jobs")).toBe("dark");
  });
});

/** Runs the inline <head> script against a fake page and returns whether <html> got `.dark`. */
function runScript(opts: { stored?: string | null; deviceDark: boolean; path?: string; storageThrows?: boolean }) {
  const classes = new Set<string>();
  const listeners: Record<string, () => void> = {};
  const media = { matches: opts.deviceDark, addEventListener: (_: string, fn: () => void) => void (listeners.media = fn) };
  const window = {
    matchMedia: () => media,
    addEventListener: (name: string, fn: () => void) => void (listeners[name] = fn),
  };
  const document = {
    documentElement: { classList: { toggle: (c: string, on: boolean) => void (on ? classes.add(c) : classes.delete(c)) } },
  };
  let stored = opts.stored ?? null;
  const localStorage = {
    getItem: (k: string) => {
      if (opts.storageThrows) throw new Error("blocked");
      return k === THEME_STORAGE_KEY ? stored : null;
    },
  };
  const location = { pathname: opts.path ?? "/jobs" };
  new Function("window", "document", "localStorage", "location", THEME_INIT_SCRIPT)(window, document, localStorage, location);
  return {
    isDark: () => classes.has("dark"),
    setStored: (v: string) => void (stored = v),
    fire: (name: string) => listeners[name](),
    media,
  };
}

describe("THEME_INIT_SCRIPT", () => {
  it("matches resolveTheme for every choice and device setting", () => {
    for (const stored of [null, "light", "dark", "system", "junk"]) {
      for (const deviceDark of [true, false]) {
        const page = runScript({ stored, deviceDark });
        expect(page.isDark()).toBe(resolveTheme(parseThemeChoice(stored), deviceDark) === "dark");
      }
    }
  });

  it("never darkens the customer approval page", () => {
    expect(runScript({ stored: "dark", deviceDark: true, path: "/a/tok" }).isDark()).toBe(false);
  });

  it("falls back to the device when storage is blocked", () => {
    expect(runScript({ deviceDark: true, storageThrows: true }).isDark()).toBe(true);
  });

  it("re-applies when the choice or the device setting changes", () => {
    const page = runScript({ stored: "system", deviceDark: false });
    expect(page.isDark()).toBe(false);
    page.media.matches = true;
    page.fire("media");
    expect(page.isDark()).toBe(true);
    page.setStored("light");
    page.fire(THEME_CHANGED_EVENT);
    expect(page.isDark()).toBe(false);
  });
});
