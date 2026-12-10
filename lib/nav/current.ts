/**
 * Is a menu link the page you're on? True when the path is the link itself
 * or a page under it (so /jobs/123 still marks "Jobs"). Ignores a trailing
 * slash, query and hash. "/" only matches the home page itself.
 */
export function isCurrentPath(pathname: string | null | undefined, href: string): boolean {
  if (!pathname) return false;
  const path = trimPath(pathname);
  const target = trimPath(href);
  if (target === "/") return path === "/";
  return path === target || path.startsWith(target + "/");
}

function trimPath(value: string): string {
  const bare = value.split(/[?#]/)[0] || "/";
  return bare.length > 1 && bare.endsWith("/") ? bare.slice(0, -1) : bare;
}
