type Sized = {
  roll_width_mm: number | null;
  roll_length_m: number | null;
  sheet_w_mm: number | null;
  sheet_h_mm: number | null;
  length_mm: number | null;
};

const n = (v: number | null) => (v === null ? null : Number(v).toLocaleString("en-AU", { maximumFractionDigits: 1 }));

/** "1220 mm × 50 m roll", "2440 × 1220 mm sheet", "6500 mm length" — whatever the product has. */
export function productSize(p: Sized): string {
  if (p.roll_width_mm) return `${n(p.roll_width_mm)} mm${p.roll_length_m ? ` × ${n(p.roll_length_m)} m` : ""} roll`;
  if (p.sheet_w_mm && p.sheet_h_mm) return `${n(p.sheet_w_mm)} × ${n(p.sheet_h_mm)} mm sheet`;
  if (p.length_mm) return `${n(p.length_mm)} mm length`;
  return "";
}

export const UNIT_LABELS: Record<string, [string, string]> = {
  lm: ["m", "m"],
  roll: ["roll", "rolls"],
  sheet: ["sheet", "sheets"],
  length: ["length", "lengths"],
  each: ["", ""],
};

/** "12.5 m", "3 sheets", "4" */
export function formatQty(qty: number, unit: string): string {
  const q = Number(qty);
  const [one, many] = UNIT_LABELS[unit] ?? [unit, unit];
  const word = q === 1 ? one : many;
  return `${q.toLocaleString("en-AU", { maximumFractionDigits: 3 })}${word ? ` ${word}` : ""}`;
}
