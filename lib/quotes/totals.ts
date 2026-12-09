import { quoteTotals, type QuoteTotals } from "@/lib/calc/quote";
import { quoteMaterials, type PricedProduct } from "@/lib/calc/quote-lines";

/** Product columns needed to price a quote, for a Supabase select. */
export const PRICED_PRODUCT_COLUMNS =
  "id, name, active, price_minor, price_unit, roll_width_mm, roll_length_m, sheet_w_mm, sheet_h_mm, length_mm, category:material_categories(name, sold_by, default_waste_pct)";

type ProductRow = {
  id: string;
  name: string;
  price_minor: number;
  price_unit: PricedProduct["priceUnit"];
  roll_width_mm: number | null;
  roll_length_m: number | null;
  sheet_w_mm: number | null;
  sheet_h_mm: number | null;
  length_mm: number | null;
  category: { sold_by: PricedProduct["soldBy"]; default_waste_pct: number } | null;
};

const num = (v: number | null) => (v === null ? null : Number(v));

export function toPricedProduct(p: ProductRow): PricedProduct {
  return {
    id: p.id,
    name: p.name,
    soldBy: p.category?.sold_by ?? "unit",
    priceUnit: p.price_unit,
    wastePct: Number(p.category?.default_waste_pct ?? 0),
    rollWidthMm: num(p.roll_width_mm),
    rollLengthM: num(p.roll_length_m),
    sheetWMm: num(p.sheet_w_mm),
    sheetHMm: num(p.sheet_h_mm),
    lengthMm: num(p.length_mm),
    priceMinor: p.price_minor,
  };
}

export type QuoteForTotals = {
  labour_rate_minor: number;
  markup_pct: number;
  tax_rate: number;
  quote_lines: {
    sign_type: string;
    width_mm: number;
    height_mm: number;
    qty: number;
    product_id: string | null;
    vinyl_m2: number;
    vinyl_product_id: string | null;
    labour_hours: number;
  }[];
};

/** Prices one quote. Null when it has no lines yet. `notes` lists anything that couldn't be priced. */
export function priceQuote(
  quote: QuoteForTotals,
  products: PricedProduct[],
  opts: { kerfMm: number },
): { totals: QuoteTotals; labourHours: number; notes: string[] } | null {
  if (!quote.quote_lines.length) return null;
  const { materials, notes } = quoteMaterials(
    quote.quote_lines.map((l) => ({
      signType: l.sign_type,
      widthMm: Number(l.width_mm),
      heightMm: Number(l.height_mm),
      qty: l.qty,
      productId: l.product_id,
      vinylM2: Number(l.vinyl_m2),
      vinylProductId: l.vinyl_product_id,
    })),
    products,
    opts,
  );
  const labourHours = quote.quote_lines.reduce((sum, l) => sum + Number(l.labour_hours), 0);
  const totals = quoteTotals({
    materials,
    labourHours,
    labourRateMinor: quote.labour_rate_minor,
    markupPct: Number(quote.markup_pct),
    taxRatePct: Number(quote.tax_rate),
  });
  return { totals, labourHours, notes };
}
