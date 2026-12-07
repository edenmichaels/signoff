import { describe, expect, it } from "vitest";
import { materialSchema, mockupSchema, signItemSchema, sizeSchema } from "@/lib/proofs/schema";

describe("proof form checks", () => {
  it("sign sizes are converted from the shop's units to mm", () => {
    expect(sizeSchema("mm").parse({ width: "2400", height: "600" })).toEqual({ width_mm: 2400, height_mm: 600 });
    expect(sizeSchema("in").parse({ width: "96", height: "24" })).toEqual({ width_mm: 2438.4, height_mm: 609.6 });
  });

  it("sizes must be above zero and below 100 m", () => {
    expect(sizeSchema("mm").safeParse({ width: "0", height: "600" }).success).toBe(false);
    expect(sizeSchema("mm").safeParse({ width: "abc", height: "600" }).success).toBe(false);
    expect(sizeSchema("mm").safeParse({ width: "100001", height: "600" }).success).toBe(false);
  });

  it("a sign needs a name, size and a whole-number quantity", () => {
    const ok = signItemSchema("mm").parse({ name: "Fascia", width: "2400", height: "600", qty: "2", fixing: "" });
    expect(ok).toMatchObject({ name: "Fascia", width_mm: 2400, height_mm: 600, qty: 2, fixing: null });
    expect(signItemSchema("mm").safeParse({ name: "", width: "1", height: "1", qty: "1" }).success).toBe(false);
    expect(signItemSchema("mm").safeParse({ name: "A", width: "1", height: "1", qty: "1.5" }).success).toBe(false);
  });

  it("a material needs a name and a known coverage; coverage % only 1–100", () => {
    expect(materialSchema.parse({ material_name: "Cast vinyl", coverage: "lettering", colour_code: "951-031", coverage_pct: "30" }))
      .toMatchObject({ material_name: "Cast vinyl", coverage: "lettering", coverage_pct: 30 });
    expect(materialSchema.parse({ material_name: "ACM", coverage: "backing", colour_code: "", coverage_pct: "" }))
      .toMatchObject({ colour_code: null, coverage_pct: null });
    expect(materialSchema.safeParse({ material_name: "", coverage: "backing" }).success).toBe(false);
    expect(materialSchema.safeParse({ material_name: "X", coverage: "wrap" }).success).toBe(false);
    expect(materialSchema.safeParse({ material_name: "X", coverage: "lettering", coverage_pct: "150" }).success).toBe(false);
  });

  it("mock-up placement stays sensible", () => {
    expect(mockupSchema.safeParse({ x: 0.1, y: 0.2, width: 0.5, rotation: 0 }).success).toBe(true);
    expect(mockupSchema.safeParse({ x: 0.1, y: 0.2, width: 0, rotation: 0 }).success).toBe(false);
    expect(mockupSchema.safeParse({ x: 5, y: 0.2, width: 0.5, rotation: 0 }).success).toBe(false);
  });
});
