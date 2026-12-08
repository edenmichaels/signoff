import { describe, expect, it } from "vitest";
import { clientIp } from "@/lib/approval/client-ip";

describe("client IP", () => {
  it("uses the first address the host saw", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" }))).toBe("203.0.113.5");
    expect(clientIp(new Headers({ "x-real-ip": "198.51.100.7" }))).toBe("198.51.100.7");
  });
  it("ignores junk", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "not an ip" }))).toBeNull();
    expect(clientIp(new Headers())).toBeNull();
  });
});
