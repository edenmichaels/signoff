/**
 * Deposit asked before work starts, in cents: a whole-number % of the quote total (incl. tax).
 * Rounds to the nearest cent like lib/calc/quote.ts. 0% means no deposit.
 */
export function depositMinor(totalMinor: number, depositPercent: number): number {
  if (depositPercent <= 0) return 0;
  return Math.round((totalMinor * depositPercent) / 100);
}
