/** Workshop dark mode (BRAINSTORM 1.10): the person's choice is kept on this device only. */
export const THEME_STORAGE_KEY = "signoff:theme";

export const THEME_CHOICES = ["light", "dark", "system"] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];
export type Theme = "light" | "dark";

export const THEME_CHOICE_LABELS: Record<ThemeChoice, string> = {
  light: "Light",
  dark: "Dark",
  system: "Match my device",
};

/** Anything unknown or missing means "Match my device". */
export function parseThemeChoice(value: unknown): ThemeChoice {
  return THEME_CHOICES.includes(value as ThemeChoice) ? (value as ThemeChoice) : "system";
}

/** Pages that always stay light: the customer approval page shows proofs in true colours on white. */
export function isAlwaysLightPath(pathname: string): boolean {
  return pathname === "/a" || pathname.startsWith("/a/");
}

export function resolveTheme(choice: ThemeChoice, deviceIsDark: boolean, pathname = "/"): Theme {
  if (isAlwaysLightPath(pathname)) return "light";
  if (choice === "system") return deviceIsDark ? "dark" : "light";
  return choice;
}

/** Event the Appearance control fires so the page re-applies the choice straight away. */
export const THEME_CHANGED_EVENT = "signoff:theme-changed";

/**
 * Inline script for <head>: sets `.dark` on <html> before first paint, and follows the device
 * setting while the page is open. Mirrors parseThemeChoice/resolveTheme (tested together).
 */
export const THEME_INIT_SCRIPT = `(function(){try{var d=document.documentElement,m=window.matchMedia("(prefers-color-scheme: dark)");var a=function(){var c=null;try{c=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})}catch(e){}var p=location.pathname;var dark=!(p==="/a"||p.indexOf("/a/")===0)&&(c==="dark"||(c!=="light"&&m.matches));d.classList.toggle("dark",dark)};a();m.addEventListener("change",a);window.addEventListener(${JSON.stringify(THEME_CHANGED_EVENT)},a)}catch(e){}})();`;
