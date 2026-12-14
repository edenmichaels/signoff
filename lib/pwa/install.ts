/**
 * How this phone or computer can install SignOff from the website:
 * - installed: already opened from the home screen icon, so nothing to show.
 * - prompt: the browser offered its own install box (Android Chrome, Edge, desktop Chrome), shown by our button.
 * - ios-safari: iPhone/iPad Safari: Share, then Add to Home Screen.
 * - ios-other: iPhone/iPad in another browser: Share, then Add to Home Screen (iOS 16.4+), or open in Safari.
 * - android: Android without the browser's box yet: the browser's ⋮ menu, then Install app / Add to Home screen.
 * - desktop: a computer: the install icon in the address bar, if the browser has one.
 */
export type InstallWay = "installed" | "prompt" | "ios-safari" | "ios-other" | "android" | "desktop";

export function installWay(p: { userAgent: string; standalone: boolean; hasPrompt: boolean; touchPoints?: number }): InstallWay {
  if (p.standalone) return "installed";
  if (p.hasPrompt) return "prompt";
  const ua = p.userAgent;
  // iPads on iPadOS 13+ say "Macintosh" but have touch.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (p.touchPoints ?? 0) > 1);
  if (ios) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? "ios-other" : "ios-safari";
  if (/Android/.test(ua)) return "android";
  return "desktop";
}

/** The steps to show for each way, in plain words. Empty when there's nothing to do. */
export function installSteps(way: InstallWay): string[] {
  switch (way) {
    case "installed":
    case "prompt":
      return [];
    case "ios-safari":
      return ["Tap the Share button (the square with an arrow) at the bottom of Safari.", "Scroll down and tap Add to Home Screen.", "Tap Add. SignOff is now on your home screen."];
    case "ios-other":
      return ["Tap the Share button in this browser, then Add to Home Screen.", "Don't see it? Open this page in Safari and do it from there."];
    case "android":
      return ["Tap the ⋮ menu at the top right of Chrome.", "Tap Install app (or Add to Home screen).", "Tap Install. SignOff is now with your other apps."];
    case "desktop":
      return ["Open SignOff on your phone and come to this page to install it there.", "On a computer, look for the install icon at the right of the address bar."];
  }
}
