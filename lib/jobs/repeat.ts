/** Longest job title the job form accepts. */
const MAX_TITLE = 200;

/** "Repeat of J-2026-0001: Shopfront sign", cut to fit the job title limit. */
export function repeatJobTitle(jobNumber: string, title: string): string {
  const full = `Repeat of ${jobNumber}: ${title.trim()}`;
  return full.length <= MAX_TITLE ? full : `${full.slice(0, MAX_TITLE - 1).trimEnd()}…`;
}

export type RepeatableLine = {
  position: number;
  sign_type: string;
  width_mm: number;
  height_mm: number;
  qty: number;
  product_id: string | null;
  material_name: string;
  vinyl_m2: number;
  vinyl_product_id: string | null;
  labour_hours: number;
};

/** The old quote's lines, ready to insert into the new quote: same signs, materials and hours, in the same order. */
export function copyQuoteLines(lines: RepeatableLine[], shopId: string, quoteId: string) {
  return [...lines]
    .sort((a, b) => a.position - b.position)
    .map((l, position) => ({
      shop_id: shopId,
      quote_id: quoteId,
      position,
      sign_type: l.sign_type,
      width_mm: l.width_mm,
      height_mm: l.height_mm,
      qty: l.qty,
      product_id: l.product_id,
      material_name: l.material_name,
      vinyl_m2: l.vinyl_m2,
      vinyl_product_id: l.vinyl_product_id,
      labour_hours: l.labour_hours,
    }));
}
