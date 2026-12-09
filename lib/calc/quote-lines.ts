import { buildMaterialList, type ItemForCalc, type MaterialLine, type ProductForCalc } from "./material-list";
import type { QuoteMaterial } from "./quote";

export type PricedProduct = ProductForCalc & { priceMinor: number };

export type QuoteLineForCalc = {
  signType: string;
  widthMm: number;
  heightMm: number;
  qty: number;
  productId: string | null;
  /** Vinyl for the whole line, in m². */
  vinylM2: number;
  vinylProductId: string | null;
};

/** A quantity can only be priced when it's in the unit the product is priced by. */
const PRICED_BY: Record<MaterialLine["unit"], ProductForCalc["priceUnit"]> = {
  lm: "per_lm",
  roll: "per_roll",
  sheet: "per_sheet",
  length: "per_length",
  each: "per_unit",
};

/**
 * Works out what the quote's lines use, counted the same way as "Work out materials"
 * (whole sheets, roll metres and lengths with each type's waste %), and prices it at the saved buy prices.
 */
export function quoteMaterials(
  lines: QuoteLineForCalc[],
  products: PricedProduct[],
  opts: { kerfMm: number },
): { materials: QuoteMaterial[]; notes: string[] } {
  const byId = new Map(products.map((p) => [p.id, p]));
  const notes: string[] = [];
  const items: ItemForCalc[] = [];
  const vinylM2 = new Map<string, number>();

  for (const l of lines) {
    if (l.productId && byId.has(l.productId)) {
      items.push({
        name: l.signType,
        widthMm: l.widthMm,
        heightMm: l.heightMm,
        qty: l.qty,
        materials: [{ productId: l.productId, coverage: "full_face", coveragePct: null }],
      });
    } else {
      notes.push(`"${l.signType}" has no material picked from your list, so its material isn't priced.`);
    }
    if (l.vinylM2 > 0) {
      const vinyl = l.vinylProductId ? byId.get(l.vinylProductId) : undefined;
      if (!vinyl) notes.push(`The vinyl on "${l.signType}" has no vinyl picked from your list, so it isn't priced.`);
      else if (vinyl.soldBy !== "roll") notes.push(`${vinyl.name} isn't sold by the roll, so the vinyl on "${l.signType}" isn't priced.`);
      else vinylM2.set(vinyl.id, (vinylM2.get(vinyl.id) ?? 0) + l.vinylM2);
    }
  }

  // Vinyl goes in as cut lettering (100% of a face the size of its m²), so a roll used for both
  // signs and vinyl is added up before waste and rounding to whole rolls.
  for (const [id, m2] of vinylM2) {
    items.push({
      name: "Vinyl",
      widthMm: 1000,
      heightMm: m2 * 1000,
      qty: 1,
      materials: [{ productId: id, coverage: "lettering", coveragePct: 100 }],
    });
  }
  const built = buildMaterialList(items, products, opts);
  notes.push(...built.notes);

  const materials: QuoteMaterial[] = [];
  for (const m of built.lines) {
    const p = byId.get(m.productId)!;
    if (PRICED_BY[m.unit] !== p.priceUnit) {
      notes.push(`${p.name} can't be priced: its price unit doesn't match how it's sold. Check it on the Materials page (rolls priced per roll need a roll length).`);
      continue;
    }
    materials.push({ qty: m.qty, unitPriceMinor: p.priceMinor });
  }
  return { materials, notes };
}
