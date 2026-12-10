import { describe, expect, it } from "vitest";
import { checklist, type ChecklistFacts } from "@/lib/onboarding/checklist";

const newShop: ChecklistFacts = {
  address: null,
  labourRateMinor: 0,
  markupPct: 0,
  logoPath: null,
  customerCount: 0,
  supplierCount: 0,
  materialCount: 0,
  jobCount: 0,
  proofsSentCount: 0,
  newestJobId: null,
};

const doneIds = (f: ChecklistFacts) => checklist(f).steps.filter((s) => s.done).map((s) => s.id);

describe("checklist", () => {
  it("has seven steps, none done, for a brand new shop", () => {
    const c = checklist(newShop);
    expect(c.total).toBe(7);
    expect(c.doneCount).toBe(0);
    expect(c.allDone).toBe(false);
    expect(c.steps.map((s) => s.href)).toEqual(["/settings", "/settings", "/settings", "/customers/new", "/materials", "/jobs/new", "/jobs"]);
  });

  it("only counts an address with real text", () => {
    expect(doneIds({ ...newShop, address: "   " })).toEqual([]);
    expect(doneIds({ ...newShop, address: "12 Main St, Ballarat" })).toEqual(["shop-details"]);
  });

  it("needs both labour rate and markup above zero", () => {
    expect(doneIds({ ...newShop, labourRateMinor: 9500 })).toEqual([]);
    expect(doneIds({ ...newShop, markupPct: 30 })).toEqual([]);
    expect(doneIds({ ...newShop, labourRateMinor: 9500, markupPct: 30 })).toEqual(["pricing"]);
  });

  it("ticks materials for either a supplier or a material", () => {
    expect(doneIds({ ...newShop, supplierCount: 1 })).toEqual(["materials"]);
    expect(doneIds({ ...newShop, materialCount: 3 })).toEqual(["materials"]);
  });

  it("links the proof step to the newest job when there is one", () => {
    const proof = checklist({ ...newShop, jobCount: 2, newestJobId: "abc" }).steps.find((s) => s.id === "proof");
    expect(proof?.href).toBe("/jobs/abc");
    expect(proof?.done).toBe(false);
  });

  it("is all done when every step is ticked", () => {
    const c = checklist({
      address: "12 Main St",
      labourRateMinor: 9500,
      markupPct: 30,
      logoPath: "shop/logo-1.png",
      customerCount: 1,
      supplierCount: 0,
      materialCount: 1,
      jobCount: 1,
      proofsSentCount: 1,
      newestJobId: "abc",
    });
    expect(c.doneCount).toBe(7);
    expect(c.allDone).toBe(true);
  });
});
