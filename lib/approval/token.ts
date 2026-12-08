import { createHash, randomBytes } from "node:crypto";

/** 32 random bytes → 43 URL-safe characters. */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/** A new link token. Give `token` to the customer; store only `hash`. */
export function createApprovalToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function looksLikeToken(value: string): boolean {
  return TOKEN_PATTERN.test(value);
}
