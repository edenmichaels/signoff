import { lineTotalMinor } from "./orders";

/** Quantities already include waste (see buildMaterialList). Prices are buy prices ex tax, in cents. */
export type QuoteMaterial = { qty: number; unitPriceMinor: number };

export type QuoteInput = {
  materials: QuoteMaterial[];
  labourHours: number;
  labourRateMinor: number;
  /** Added to material cost only: the labour rate already includes the shop's margin. */
  markupPct: number;
  /** Shop tax rate in %, e.g. 10 for GST. Added once on the subtotal. */
  taxRatePct: number;
};

export type QuoteTotals = {
  materialCostMinor: number;
  markupMinor: number;
  labourMinor: number;
  subtotalMinor: number;
  taxMinor: number;
  totalMinor: number;
};

/** Every step rounds to the nearest cent; the total is the exact sum of the rounded parts. */
export function quoteTotals(input: QuoteInput): QuoteTotals {
  const materialCostMinor = input.materials.reduce((sum, m) => sum + lineTotalMinor(m.qty, m.unitPriceMinor), 0);
  const markupMinor = Math.round((materialCostMinor * input.markupPct) / 100);
  const labourMinor = lineTotalMinor(input.labourHours, input.labourRateMinor);
  const subtotalMinor = materialCostMinor + markupMinor + labourMinor;
  const taxMinor = Math.round((subtotalMinor * input.taxRatePct) / 100);
  return { materialCostMinor, markupMinor, labourMinor, subtotalMinor, taxMinor, totalMinor: subtotalMinor + taxMinor };
}
