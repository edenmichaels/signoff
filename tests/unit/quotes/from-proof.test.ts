import { describe, expect, it } from "vitest";
import { linesFromProof, type ProofSign } from "@/lib/quotes/from-proof";

const fascia: ProofSign = {
  name: "Shopfront fascia",
  widthMm: 2400,
  heightMm: 600,
  qty: 1,
  materials: [
    { productId: "acm", name: "ACM 3 mm white", coverage: "backing", coveragePct: null },
    { productId: "vinyl", name: "Cast vinyl black", coverage: "lettering", coveragePct: 25 },
  ],
};

describe("quote lines from a proof", () => {
  it("each sign becomes a line; lettering coverage becomes vinyl m²", () => {
    const r = linesFromProof([fascia, { ...fascia, name: "Side sign", widthMm: 600, heightMm: 600, qty: 2 }]);
    expect(r.lines[0]).toEqual({
      sign_type: "Shopfront fascia",
      width_mm: 2400,
      height_mm: 600,
      qty: 1,
      product_id: "acm",
      material_name: "ACM 3 mm white",
      vinyl_m2: 0.36, // 1.44 m² × 25%
      vinyl_product_id: "vinyl",
      labour_hours: 0,
    });
    expect(r.lines[1]).toMatchObject({ qty: 2, vinyl_m2: 0.18 }); // 0.36 m² × 2 × 25%
    expect(r.notes).toEqual([]);
  });

  it("lettering with no coverage % counts the whole face", () => {
    const r = linesFromProof([{ ...fascia, materials: [{ productId: "vinyl", name: "Cast vinyl", coverage: "lettering", coveragePct: null }] }]);
    expect(r.lines[0]).toMatchObject({ vinyl_m2: 1.44, product_id: null, material_name: "Material not chosen yet" });
  });

  it("frames and extra materials are pointed out, not lost", () => {
    const r = linesFromProof([
      {
        ...fascia,
        materials: [
          ...fascia.materials,
          { productId: "alu", name: "Aluminium angle", coverage: "frame", coveragePct: null },
          { productId: "vinyl2", name: "Cast vinyl red", coverage: "lettering", coveragePct: 5 },
        ],
      },
    ]);
    expect(r.lines[0].vinyl_m2).toBe(0.432); // 1.44 × (25% + 5%)
    expect(r.notes).toEqual([
      `"Shopfront fascia" also uses Aluminium angle. Add it as its own line if you charge for it.`,
      `"Shopfront fascia" has more than one vinyl. All of it is priced as Cast vinyl black; change it if they cost different amounts.`,
    ]);
  });
});
