import { cutVinylMetres } from "./lettering";
import { lengthsNeeded } from "./lengths";
import { rollMaterial } from "./roll";
import { sheetsNeeded } from "./sheets";

export type ProductForCalc = {
  id: string;
  name: string;
  soldBy: "roll" | "sheet" | "length" | "unit";
  priceUnit: "per_lm" | "per_roll" | "per_sheet" | "per_length" | "per_unit";
  wastePct: number;
  rollWidthMm?: number | null;
  rollLengthM?: number | null;
  sheetWMm?: number | null;
  sheetHMm?: number | null;
  lengthMm?: number | null;
};

export type ItemForCalc = {
  name: string;
  widthMm: number;
  heightMm: number;
  qty: number;
  materials: { productId: string | null; coverage: "full_face" | "lettering" | "backing" | "frame"; coveragePct: number | null }[];
};

export type MaterialLine = { productId: string; qty: number; unit: "lm" | "roll" | "sheet" | "length" | "each"; note: string | null };

/**
 * Works out how much of each product the signs need.
 * Full face and backing use the sign's size; lettering uses coverage % of the face; frame uses the sign's perimeter.
 */
export function buildMaterialList(
  items: ItemForCalc[],
  products: ProductForCalc[],
  opts: { kerfMm: number },
): { lines: MaterialLine[]; notes: string[] } {
  const byId = new Map(products.map((p) => [p.id, p]));
  const notes: string[] = [];
  type Need = { pieces: { widthMm: number; heightMm: number; qty: number }[]; lettering: number; cuts: { lengthMm: number; qty: number }[]; units: number };
  const needs = new Map<string, Need>();

  for (const item of items) {
    for (const m of item.materials) {
      if (!m.productId || !byId.has(m.productId)) {
        notes.push(`A material on "${item.name}" isn't linked to a product, so it isn't counted.`);
        continue;
      }
      const product = byId.get(m.productId)!;
      const need = needs.get(product.id) ?? { pieces: [], lettering: 0, cuts: [], units: 0 };
      needs.set(product.id, need);
      const face = { widthMm: item.widthMm, heightMm: item.heightMm, qty: item.qty };
      if (product.soldBy === "length" || m.coverage === "frame") {
        need.cuts.push({ lengthMm: item.widthMm, qty: 2 * item.qty }, { lengthMm: item.heightMm, qty: 2 * item.qty });
      } else if (product.soldBy === "unit") {
        need.units += item.qty;
      } else if (m.coverage === "lettering" && product.soldBy === "roll") {
        if (!m.coveragePct) {
          notes.push(`Lettering on "${item.name}" has no coverage %, so the whole face is counted.`);
          need.pieces.push(face);
        } else {
          need.lettering += cutVinylMetres(face, m.coveragePct, { usableWidthMm: product.rollWidthMm ?? 1220, wastePct: 0 });
        }
      } else {
        need.pieces.push(face);
      }
    }
  }

  const lines: MaterialLine[] = [];
  for (const [id, need] of needs) {
    const p = byId.get(id)!;
    if (p.soldBy === "roll") {
      const width = p.rollWidthMm ?? 1220;
      const fromPieces = need.pieces.length ? rollMaterial(need.pieces, { usableWidthMm: width, wastePct: 0 }).metres : 0;
      const raw = fromPieces + need.lettering;
      const metres = Math.ceil(raw * (1 + p.wastePct / 100) * 10 - 1e-9) / 10;
      if (p.priceUnit === "per_roll" && p.rollLengthM) {
        lines.push({ productId: id, qty: Math.ceil(metres / p.rollLengthM - 1e-9), unit: "roll", note: `${metres} m` });
      } else {
        lines.push({ productId: id, qty: metres, unit: "lm", note: null });
      }
    } else if (p.soldBy === "sheet") {
      const sheet = { widthMm: p.sheetWMm ?? 2440, heightMm: p.sheetHMm ?? 1220 };
      const r = sheetsNeeded(need.pieces, sheet);
      for (const o of r.oversize) notes.push(`${o.widthMm} × ${o.heightMm} mm is bigger than a ${p.name} sheet, so it isn't counted.`);
      if (r.sheets) lines.push({ productId: id, qty: r.sheets, unit: "sheet", note: null });
    } else if (p.soldBy === "length") {
      const r = lengthsNeeded(need.cuts, { stockMm: p.lengthMm ?? 6500, kerfMm: opts.kerfMm });
      for (const o of r.oversize) notes.push(`A ${o} mm cut is longer than a ${p.name} length, so it isn't counted.`);
      if (r.lengths) lines.push({ productId: id, qty: r.lengths, unit: "length", note: null });
    } else {
      lines.push({ productId: id, qty: need.units, unit: "each", note: null });
    }
  }
  return { lines, notes };
}
