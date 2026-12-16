// Remembers which page intro bars ("hint bars") a person has hidden, in the browser's localStorage.
// Every storage call is wrapped: private browsing or blocked storage must never break a page.

export const HINT_KEY_PREFIX = "signoff:hint-hidden:";

type HintStorage = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

export function hintKey(id: string): string {
  return `${HINT_KEY_PREFIX}${id}`;
}

/** The browser's localStorage, or null when there isn't one or it is blocked. */
export function getHintStorage(): HintStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** True only when the bar was hidden and storage can be read. If in doubt, show the bar. */
export function isHintHidden(storage: HintStorage | null, id: string): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(hintKey(id)) === "1";
  } catch {
    return false;
  }
}

/** Returns false when the choice couldn't be saved. */
export function hideHint(storage: HintStorage | null, id: string): boolean {
  if (!storage) return false;
  try {
    storage.setItem(hintKey(id), "1");
    return true;
  } catch {
    return false;
  }
}

/** Shows every hidden intro bar again. Returns how many were cleared. */
export function clearHiddenHints(storage: HintStorage | null): number {
  if (!storage) return 0;
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key?.startsWith(HINT_KEY_PREFIX)) keys.push(key);
    }
    for (const key of keys) storage.removeItem(key);
    return keys.length;
  } catch {
    return 0;
  }
}

// The Help page switch that shows every "?" tip, not just the key ones.
export const ALL_TIPS_KEY = "signoff:all-tips";

/** True only when the person turned on "Show all tips" and storage can be read. */
export function showsAllTips(storage: HintStorage | null): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(ALL_TIPS_KEY) === "1";
  } catch {
    return false;
  }
}

/** Returns false when the choice couldn't be saved. */
export function setShowAllTips(storage: HintStorage | null, on: boolean): boolean {
  if (!storage) return false;
  try {
    if (on) storage.setItem(ALL_TIPS_KEY, "1");
    else storage.removeItem(ALL_TIPS_KEY);
    return true;
  } catch {
    return false;
  }
}
