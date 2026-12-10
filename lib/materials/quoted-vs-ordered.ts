import { lineTotalMinor } from "@/lib/calc/orders";

/** One of this job's materials that is on a supplier order, at the price saved on that order line (cents, ex tax). */
export type OrderedLine = { qty: number; unitPriceMinor: number };

export type QuotedVsOrdered =
  | { kind: "compare"; quotedMinor: number; orderedMinor: number; diffMinor: number }
  | { kind: "no-quote" }
  | { kind: "nothing-ordered"; quotedMinor: number }
  | { kind: "neither" };

/** Compares the quote's material cost with what's been ordered for the job. All money in whole cents. */
export function quotedVsOrdered(quotedMinor: number | null, ordered: OrderedLine[]): QuotedVsOrdered {
  if (quotedMinor === null && !ordered.length) return { kind: "neither" };
  if (quotedMinor === null) return { kind: "no-quote" };
  if (!ordered.length) return { kind: "nothing-ordered", quotedMinor };
  const orderedMinor = ordered.reduce((sum, l) => sum + lineTotalMinor(l.qty, l.unitPriceMinor), 0);
  return { kind: "compare", quotedMinor, orderedMinor, diffMinor: orderedMinor - quotedMinor };
}

/** "$12.00 more than quoted", "$5.00 under the quote" or "Same as the quote". */
export function differenceText(diffMinor: number, format: (minor: number) => string): string {
  if (diffMinor > 0) return `${format(diffMinor)} more than quoted`;
  if (diffMinor < 0) return `${format(-diffMinor)} under the quote`;
  return "Same as the quote";
}
