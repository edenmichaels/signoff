/**
 * What to invoice for an installed job. An accepted quote's total is what the customer agreed to, so it wins
 * over today's prices; without one, today's quote total is used and flagged so the office checks it.
 */
export type InvoiceRow = {
  jobId: string;
  totalMinor: number | null;
  depositPaidMinor: number;
  /** Total less any deposit already paid. Null when there's no quote total. */
  balanceMinor: number | null;
  /** "accepted": the customer's accepted quote; "today": priced today; "none": no quote. */
  basis: "accepted" | "today" | "none";
  /** Something on today's quote couldn't be priced, so the total is too low. */
  unpriced: boolean;
};

export function invoiceRow(p: {
  jobId: string;
  accepted: { totalMinor: number } | null;
  today: { totalMinor: number; complete: boolean } | null;
  depositPaidMinor: number | null;
}): InvoiceRow {
  const deposit = Math.max(0, p.depositPaidMinor ?? 0);
  const totalMinor = p.accepted?.totalMinor ?? p.today?.totalMinor ?? null;
  return {
    jobId: p.jobId,
    totalMinor,
    depositPaidMinor: deposit,
    balanceMinor: totalMinor === null ? null : totalMinor - deposit,
    basis: p.accepted ? "accepted" : p.today ? "today" : "none",
    unpriced: !p.accepted && p.today !== null && !p.today.complete,
  };
}
