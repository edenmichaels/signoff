/** J-2026-0001. The database makes the real numbers; this mirrors its format. */
export function formatJobNumber(prefix: string, year: number, n: number): string {
  return `${prefix}-${year}-${String(n).padStart(4, "0")}`;
}
