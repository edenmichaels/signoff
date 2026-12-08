export type LinkState = "active" | "expired" | "revoked";

export function linkState(link: { expiresAt: string | Date; revoked: boolean }, now = new Date()): LinkState {
  if (link.revoked) return "revoked";
  return new Date(link.expiresAt).getTime() <= now.getTime() ? "expired" : "active";
}

export function expiryFrom(now: Date, days: number): Date {
  return new Date(now.getTime() + days * 86_400_000);
}
