import { describe, expect, it } from "vitest";
import { buildMaterialList, type ProductForCalc } from "@/lib/calc/material-list";

const acm: ProductForCalc = { id: "acm", name: "ACM 3 mm white", soldBy: "sheet", priceUnit: "per_sheet", wastePct: 0, sheetWMm: 2440, sheetHMm: 1220 };
const vinyl: ProductForCalc = { id: "vinyl", name: "Cast vinyl white", soldBy: "roll", priceUnit: "per_lm", wastePct: 10, rollWidthMm: 610, rollLengthM: 25 };
const print: ProductForCalc = { id: "print", name: "Print media", soldBy: "roll", priceUnit: "per_roll", wastePct: 0, rollWidthMm: 1370, rollLengthM: 50 };
const alu: ProductForCalc = { id: "alu", name: "Aluminium angle 25", soldBy: "length", priceUnit: "per_length", wastePct: 0, lengthMm: 6500 };
const screws: ProductForCalc = { id: "rivnut", name: "Rivnuts", soldBy: "unit", priceUnit: "per_unit", wastePct: 0 };

describe("material list from a proof", () => {
  const list = buildMaterialList(
    [
      {
        name: "Fascia",
        widthMm: 2400,
        heightMm: 600,
        qty: 1,
        materials: [
          { productId: "acm", coverage: "backing", coveragePct: null },
          { productId: "vinyl", coverage: "lettering", coveragePct: 25 },
          { productId: "print", coverage: "full_face", coveragePct: null },
          { productId: "alu", coverage: "frame", coveragePct: null },
        ],
      },
    ],
    [acm, vinyl, print, alu, screws],
    { kerfMm: 3 },
  );
  const by = (id: string) => list.lines.find((l) => l.productId === id)!;

  it("sheets for backing", () => expect(by("acm")).toMatchObject({ qty: 1, unit: "sheet" }));
  it("linear metres for cut lettering, with waste", () => expect(by("vinyl")).toMatchObject({ qty: 0.7, unit: "lm" })); // 0.59 × 1.1 = 0.649 → 0.7
  it("whole rolls for per-roll products", () => expect(by("print")).toMatchObject({ qty: 1, unit: "roll" }));
  it("stock lengths for a frame around the sign", () => expect(by("alu")).toMatchObject({ qty: 1, unit: "length" })); // 2400+2400+600+600 + kerf = 6012 → 1 length
  it("skips materials not linked to a product, and says so", () => {
    const l = buildMaterialList(
      [{ name: "A", widthMm: 100, heightMm: 100, qty: 1, materials: [{ productId: null, coverage: "full_face", coveragePct: null }] }],
      [],
      { kerfMm: 3 },
    );
    expect(l.lines).toEqual([]);
    expect(l.notes[0]).toMatch(/isn't linked to a product/);
  });
  it("adds up the same product across signs", () => {
    const l = buildMaterialList(
      [
        { name: "A", widthMm: 1200, heightMm: 600, qty: 2, materials: [{ productId: "acm", coverage: "full_face", coveragePct: null }] },
        { name: "B", widthMm: 1200, heightMm: 600, qty: 2, materials: [{ productId: "acm", coverage: "full_face", coveragePct: null }] },
      ],
      [acm],
      { kerfMm: 3 },
    );
    expect(l.lines).toEqual([expect.objectContaining({ productId: "acm", qty: 1, unit: "sheet" })]);
  });
});
