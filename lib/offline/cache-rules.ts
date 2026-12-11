/**
 * Which requests the offline service worker (public/sw.js) may keep a copy of.
 * public/sw.js is plain JS and can't import this file, so it repeats these rules;
 * tests/unit/offline/cache-rules.test.ts runs both against the same table so they can't drift apart.
 */

/** Bump when the rules or the cached page format change: old caches are deleted when the new worker starts. */
export const OFFLINE_CACHE_VERSION = 1;
export const OFFLINE_CACHE_PREFIX = "signoff-offline-";
export const PAGE_CACHE = `${OFFLINE_CACHE_PREFIX}pages-v${OFFLINE_CACHE_VERSION}`;
export const STATIC_CACHE = `${OFFLINE_CACHE_PREFIX}static-v${OFFLINE_CACHE_VERSION}`;
/** Added to the stored copy of a page so we can say when it was saved. */
export const SAVED_AT_HEADER = "X-SignOff-Saved-At";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const JOB_PAGE = new RegExp(`^/jobs(?:/${UUID})?/?$`, "i");

/** Only the jobs list and a single job page. Not /jobs/new, /jobs/tv, /jobs/export or anything under a job. */
export function isCacheablePagePath(pathname: string): boolean {
  return JOB_PAGE.test(pathname);
}

export type OfflineRequestKind = "page" | "static" | "clear" | "ignore";

export type OfflineRequestInfo = {
  method: string;
  url: string;
  /** The app's own origin, e.g. https://app.example.com */
  origin: string;
  /** Request.mode: "navigate" for a full page load. */
  mode: string;
};

/**
 * page: network first, keep a copy. static: Next build files (never change once built).
 * clear: the login page, so the saved jobs of the last person are wiped. ignore: leave to the browser.
 */
export function classifyRequest({ method, url, origin, mode }: OfflineRequestInfo): OfflineRequestKind {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return "ignore";
  }
  if (parsed.origin !== origin) return "ignore";
  if (parsed.pathname === "/login" || parsed.pathname.startsWith("/login/") || parsed.pathname.startsWith("/auth/callback")) return "clear";
  if (method !== "GET") return "ignore";
  if (parsed.pathname.startsWith("/_next/static/")) return "static";
  if (mode === "navigate" && isCacheablePagePath(parsed.pathname)) return "page";
  return "ignore";
}

/** Only keep a full, normal HTML page from our own server: no errors, no redirects. */
export function isStorableResponse(res: { ok: boolean; status: number; type: string; redirected: boolean; contentType: string | null }): boolean {
  return res.ok && res.status === 200 && res.type === "basic" && !res.redirected && (res.contentType ?? "").startsWith("text/html");
}
