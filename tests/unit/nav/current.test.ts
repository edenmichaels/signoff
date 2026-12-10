import { describe, expect, it } from "vitest";
import { isCurrentPath } from "@/lib/nav/current";

describe("isCurrentPath", () => {
  it("matches the exact page", () => {
    expect(isCurrentPath("/jobs", "/jobs")).toBe(true);
  });

  it("matches sub-pages", () => {
    expect(isCurrentPath("/jobs/123", "/jobs")).toBe(true);
    expect(isCurrentPath("/jobs/123/quote", "/jobs")).toBe(true);
    expect(isCurrentPath("/settings/team", "/settings")).toBe(true);
  });

  it("does not match a different page that shares a prefix", () => {
    expect(isCurrentPath("/jobsheet", "/jobs")).toBe(false);
    expect(isCurrentPath("/customers", "/jobs")).toBe(false);
    expect(isCurrentPath("/orders", "/materials")).toBe(false);
  });

  it("ignores a trailing slash, query and hash", () => {
    expect(isCurrentPath("/jobs/", "/jobs")).toBe(true);
    expect(isCurrentPath("/jobs?status=draft", "/jobs")).toBe(true);
    expect(isCurrentPath("/help#quotes", "/help")).toBe(true);
    expect(isCurrentPath("/jobs", "/jobs/")).toBe(true);
  });

  it("only matches home on the home page", () => {
    expect(isCurrentPath("/", "/")).toBe(true);
    expect(isCurrentPath("/jobs", "/")).toBe(false);
  });

  it("is false with no path", () => {
    expect(isCurrentPath(null, "/jobs")).toBe(false);
    expect(isCurrentPath(undefined, "/jobs")).toBe(false);
    expect(isCurrentPath("", "/jobs")).toBe(false);
  });
});
