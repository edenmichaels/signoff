import { describe, expect, it } from "vitest";
import { createApprovalToken, hashToken, looksLikeToken } from "@/lib/approval/token";

describe("approval link tokens", () => {
  it("are at least 32 random bytes, URL-safe, and different every time", () => {
    const a = createApprovalToken();
    const b = createApprovalToken();
    expect(a.token).not.toBe(b.token);
    expect(Buffer.from(a.token, "base64url").length).toBeGreaterThanOrEqual(32);
    expect(a.token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(looksLikeToken(a.token)).toBe(true);
  });

  it("are stored only as a SHA-256 hash, never as the token itself", () => {
    const { token, hash } = createApprovalToken();
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(token);
    expect(hashToken(token)).toBe(hash);
  });

  it("reject anything that isn't shaped like a token", () => {
    expect(looksLikeToken("")).toBe(false);
    expect(looksLikeToken("short")).toBe(false);
    expect(looksLikeToken("x".repeat(43) + "!")).toBe(false);
    expect(looksLikeToken("../../etc/passwd")).toBe(false);
  });
});
