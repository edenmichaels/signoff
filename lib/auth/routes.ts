/** Pages anyone can open without signing in. Customer approval links will be added here in Phase 3. */
const PUBLIC_PATHS = ["/login", "/auth/callback", "/auth/error"] as const;

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Where to send someone, or null to let them through. */
export function authRedirect(pathname: string, isLoggedIn: boolean): string | null {
  if (isLoggedIn) {
    return pathname === "/login" ? "/" : null;
  }
  if (isPublicPath(pathname)) return null;
  if (pathname === "/") return "/login";
  return `/login?next=${encodeURIComponent(pathname)}`;
}

/** Only allow redirects to paths inside this app, never to another website. */
export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/")) return "/";
  if (value.startsWith("//") || value.startsWith("/\\")) return "/";
  return value;
}
