/** Money is stored as whole minor units (cents). These convert for typing and showing only. */

export function parseMoneyToMinor(input: string): number | null {
  const cleaned = input.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{0,2})?$|^\.\d{1,2}$/.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  return Number(whole || "0") * 100 + Number((frac + "00").slice(0, 2));
}

export function formatMoney(minor: number, currency: string): string {
  return new Intl.NumberFormat("en-AU", { style: "currency", currency, currencyDisplay: "narrowSymbol" }).format(minor / 100);
}
