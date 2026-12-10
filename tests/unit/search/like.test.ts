import { describe, expect, it } from "vitest";
import { containsPattern, escapeLike, ilikeAny } from "@/lib/search/like";

describe("escapeLike", () => {
  it("leaves plain words alone", () => {
    expect(escapeLike("Smith Plumbing")).toBe("Smith Plumbing");
  });

  it("escapes % and _ so they match literally", () => {
    expect(escapeLike("50% off")).toBe("50\\% off");
    expect(escapeLike("job_12")).toBe("job\\_12");
  });

  it("escapes a backslash before anything else", () => {
    expect(escapeLike("a\\b%")).toBe("a\\\\b\\%");
  });
});

describe("containsPattern", () => {
  it("wraps the escaped text in wildcards", () => {
    expect(containsPattern("100%")).toBe("%100\\%%");
  });
});

describe("ilikeAny", () => {
  it("builds one ilike filter per column with a quoted value", () => {
    expect(ilikeAny(["name", "email"], "smith")).toBe('name.ilike."%smith%",email.ilike."%smith%"');
  });

  it("keeps commas, dots and brackets inside the quotes", () => {
    expect(ilikeAny(["name"], "Smith, J. (Pty)")).toBe('name.ilike."%Smith, J. (Pty)%"');
  });

  it("escapes quotes and the LIKE backslashes for PostgREST", () => {
    expect(ilikeAny(["title"], '12" sign_1')).toBe('title.ilike."%12\\" sign\\\\_1%"');
  });
});
