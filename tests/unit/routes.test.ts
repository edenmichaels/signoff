import { describe, expect, it } from "vitest";
import { authRedirect, isPublicPath, safeNextPath } from "@/lib/auth/routes";

describe("isPublicPath", () => {
  it.each(["/login", "/auth/callback", "/auth/error"])("%s is public", (p) => {
    expect(isPublicPath(p)).toBe(true);
  });

  it.each(["/", "/jobs", "/settings", "/loginx"])("%s needs a login", (p) => {
    expect(isPublicPath(p)).toBe(false);
  });
});

describe("authRedirect", () => {
  it("sends a logged-out visitor to the login page, remembering where they were going", () => {
    expect(authRedirect("/jobs", false)).toBe("/login?next=%2Fjobs");
  });

  it("does not add next=/ for the home page", () => {
    expect(authRedirect("/", false)).toBe("/login");
  });

  it("lets a logged-out visitor see public pages", () => {
    expect(authRedirect("/login", false)).toBeNull();
  });

  it("sends a logged-in user away from the login page", () => {
    expect(authRedirect("/login", true)).toBe("/");
  });

  it("lets a logged-in user see private pages", () => {
    expect(authRedirect("/jobs", true)).toBeNull();
  });
});

describe("safeNextPath", () => {
  it("keeps a normal in-app path", () => {
    expect(safeNextPath("/jobs/123")).toBe("/jobs/123");
  });

  it.each([null, "", "https://evil.example", "//evil.example", "/\\evil.example", "jobs"])(
    "falls back to / for %s",
    (value) => {
      expect(safeNextPath(value)).toBe("/");
    },
  );
});

describe("customer approval links", () => {
  it("open without signing in", () => {
    expect(authRedirect("/a/abc123", false)).toBeNull();
    expect(authRedirect("/q/abc123", false)).toBeNull();
  });
  it("don't open up similar-looking pages", () => {
    expect(authRedirect("/about", false)).toBe("/login?next=%2Fabout");
    expect(authRedirect("/a", false)).toBeNull();
  });
});
