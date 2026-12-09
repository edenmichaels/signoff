/** PDF points per millimetre: 1 pt = 1/72 inch. */
export const mmToPt = (mm: number) => (mm * 72) / 25.4;
export const ptToMm = (pt: number) => (pt * 25.4) / 72;

/** Largest page side a PDF allows without UserUnit (200 inches ≈ 5080 mm). */
export const PDF_MAX_PT = 14400;

// Common drawing scales. Close steps, so the sign fills most of the sheet and stays readable.
const STANDARD_SCALES = [
  1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10, 12.5, 15, 20, 25, 30, 40, 50, 60, 75, 80, 100, 125, 150, 200, 250, 300, 400,
  500,
];

/** Returns N for a 1:N drawing scale that fits the sign inside the area. */
export function chooseScale(
  sign: { widthMm: number; heightMm: number },
  area: { widthMm: number; heightMm: number },
): number {
  const needed = Math.max(sign.widthMm / area.widthMm, sign.heightMm / area.heightMm);
  return STANDARD_SCALES.find((s) => s >= needed) ?? Math.ceil(needed);
}

/** A round real-world length (mm) whose bar is at most maxPaperMm long on paper. */
export function scaleBarLengthMm(scale: number, maxPaperMm: number): number {
  const maxReal = scale * maxPaperMm;
  const magnitude = 10 ** Math.floor(Math.log10(maxReal));
  for (const step of [5, 2, 1]) {
    if (step * magnitude <= maxReal) return step * magnitude;
  }
  return magnitude;
}
