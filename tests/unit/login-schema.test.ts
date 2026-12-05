import { describe, expect, it } from "vitest";
import { loginSchema } from "@/lib/auth/login-schema";

describe("loginSchema", () => {
  it("accepts a normal email and tidies it", () => {
    const result = loginSchema.safeParse({ email: "  Eden@Example.com " });
    expect(result.success).toBe(true);
    expect(result.data?.email).toBe("eden@example.com");
  });

  it.each(["", "eden", "eden@", "@example.com"])("rejects %j", (email) => {
    const result = loginSchema.safeParse({ email });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Enter a valid email address.");
  });
});
