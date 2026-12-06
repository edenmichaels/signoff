/** Everything is stored in millimetres. These convert for display and input only. */
export type Units = "mm" | "in";

const MM_PER_INCH = 25.4;

export function toMm(value: number, units: Units): number {
  return units === "in" ? value * MM_PER_INCH : value;
}

export function fromMm(mm: number, units: Units): number {
  return units === "in" ? mm / MM_PER_INCH : mm;
}

export function formatLength(mm: number, units: Units): string {
  if (units === "mm") return `${Math.round(mm)} mm`;
  const inches = Math.round(fromMm(mm, "in") * 100) / 100;
  return `${inches}"`;
}
