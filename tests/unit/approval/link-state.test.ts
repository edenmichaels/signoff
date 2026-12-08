import { describe, expect, it } from "vitest";
import { expiryFrom, linkState } from "@/lib/approval/link-state";

const now = new Date("2026-12-08T00:00:00Z");

describe("approval link state", () => {
  it("is active before it expires", () => {
    expect(linkState({ expiresAt: "2026-12-09T00:00:00Z", revoked: false }, now)).toBe("active");
  });
  it("is expired after the expiry time", () => {
    expect(linkState({ expiresAt: "2026-12-07T23:59:59Z", revoked: false }, now)).toBe("expired");
  });
  it("is revoked when the shop turned it off, even if not expired", () => {
    expect(linkState({ expiresAt: "2027-01-01T00:00:00Z", revoked: true }, now)).toBe("revoked");
  });
  it("expires the shop's number of days after it is made", () => {
    expect(expiryFrom(now, 14).toISOString()).toBe("2026-12-22T00:00:00.000Z");
  });
});
