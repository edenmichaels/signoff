/** Display-only checks on a priced quote. Reads figures already worked out; never changes a price. */

export type QuoteCheckWarning = "no-labour-rate" | "no-markup";

export type QuoteCheckInput = {
  /** Markup on materials, in cents. */
  markupMinor: number;
  /** Price before tax (subtotal), in cents. */
  subtotalMinor: number;
  /** Labour rate saved on the quote, in cents per hour. */
  labourRateMinor: number;
  /** Markup % saved on the quote. */
  markupPct: number;
};

export type QuoteCheck = {
  /** Markup as a % of the price before tax, rounded to 1 decimal; null when the price is 0. */
  markupSharePct: number | null;
  warnings: QuoteCheckWarning[];
};

export function quoteCheck({ markupMinor, subtotalMinor, labourRateMinor, markupPct }: QuoteCheckInput): QuoteCheck {
  const markupSharePct = subtotalMinor > 0 ? Math.round((markupMinor / subtotalMinor) * 1000) / 10 : null;
  const warnings: QuoteCheckWarning[] = [];
  if (Number(labourRateMinor) === 0) warnings.push("no-labour-rate");
  if (Number(markupPct) === 0) warnings.push("no-markup");
  return { markupSharePct, warnings };
}
