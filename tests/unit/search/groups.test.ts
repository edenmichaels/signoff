import { describe, expect, it } from "vitest";
import { flattenResults, moveActive, normaliseSearch, productHref, searchKindsFor, type SearchGroup } from "@/lib/search/groups";

describe("searchKindsFor", () => {
  it("lets the owner and office search everything", () => {
    expect(searchKindsFor("owner")).toEqual(["jobs", "customers", "sites", "products", "suppliers"]);
    expect(searchKindsFor("office")).toEqual(["jobs", "customers", "sites", "products", "suppliers"]);
  });

  it("gives designers jobs and products only", () => {
    expect(searchKindsFor("designer")).toEqual(["jobs", "products"]);
  });

  it("gives installers jobs only", () => {
    expect(searchKindsFor("installer")).toEqual(["jobs"]);
  });
});

describe("normaliseSearch", () => {
  it("trims and squashes spaces", () => {
    expect(normaliseSearch("  Smith   Plumbing \n")).toBe("Smith Plumbing");
  });

  it("drops * and control characters", () => {
    expect(normaliseSearch("ute*\u0000wrap")).toBe("ute wrap");
  });

  it("caps the length at 100 characters", () => {
    expect(normaliseSearch("a".repeat(150))).toHaveLength(100);
  });

  it("returns an empty string for anything that isn't text", () => {
    expect(normaliseSearch(undefined)).toBe("");
    expect(normaliseSearch(["a"])).toBe("");
    expect(normaliseSearch("   ")).toBe("");
  });
});

describe("productHref", () => {
  const product = { id: "p1", category_id: "c1", active: true };

  it("opens the edit page for people who manage materials", () => {
    expect(productHref("office", product)).toBe("/materials/products/p1");
  });

  it("opens the materials list for designers", () => {
    expect(productHref("designer", product)).toBe("/materials?category=c1");
    expect(productHref("designer", { ...product, active: false })).toBe("/materials?category=c1&hidden=1");
  });
});

describe("flattenResults and moveActive", () => {
  const item = (id: string) => ({ id, href: `/x/${id}`, title: id, detail: "" });
  const groups: SearchGroup[] = [
    { kind: "jobs", label: "Jobs", items: [item("j1"), item("j2")] },
    { kind: "customers", label: "Customers", items: [item("c1")] },
  ];

  it("lists results in the order shown", () => {
    expect(flattenResults(groups).map((i) => i.id)).toEqual(["j1", "j2", "c1"]);
  });

  it("moves down and up, wrapping at the ends", () => {
    expect(moveActive(-1, 1, 3)).toBe(0);
    expect(moveActive(-1, -1, 3)).toBe(2);
    expect(moveActive(0, 1, 3)).toBe(1);
    expect(moveActive(2, 1, 3)).toBe(0);
    expect(moveActive(0, -1, 3)).toBe(2);
  });

  it("highlights nothing when there are no results", () => {
    expect(moveActive(0, 1, 0)).toBe(-1);
  });
});
