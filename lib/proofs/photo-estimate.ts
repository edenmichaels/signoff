/** "Size from a photo" (BRAINSTORM N13): rough sign size from a site photo and one thing of known width. Pure maths, photo pixels in, mm out. */

export type Point = { x: number; y: number };
export type Box = { x: number; y: number; width: number; height: number };

/** Quick picks for the reference line: real widths of things that are in most site photos. */
export const REFERENCE_PRESETS = [
  { id: "door", label: "Standard door", mm: 820 },
  { id: "brick", label: "Brick", mm: 230 },
  { id: "a4", label: "A4 sheet (long side)", mm: 297 },
] as const;

/** A reference line shorter than this (photo pixels) is too short to give a useful scale. */
export const MIN_REFERENCE_PX = 10;

export const distancePx = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

/** The box between two corners, whichever way it was dragged. */
export function boxFromCorners(a: Point, b: Point): Box {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) };
}

export const roundTo10 = (mm: number) => Math.round(mm / 10) * 10;

/** A typed custom width in mm, or null when it isn't a sensible positive number (max 100 m). */
export function parseWidthMm(text: string): number | null {
  const n = Number(text.trim().replace(/\s*mm$/i, ""));
  return Number.isFinite(n) && n > 0 && n <= 100_000 ? n : null;
}

/**
 * Estimated sign size in mm, rounded to the nearest 10 mm. Scale = known width ÷ reference line length,
 * then the box is converted with that scale. Null when the reference or box can't give an answer.
 */
export function estimateSignSize(input: { reference: [Point, Point]; referenceMm: number; box: Box }): { widthMm: number; heightMm: number } | null {
  const refPx = distancePx(input.reference[0], input.reference[1]);
  if (refPx < MIN_REFERENCE_PX || !(input.referenceMm > 0)) return null;
  const mmPerPx = input.referenceMm / refPx;
  const widthMm = roundTo10(input.box.width * mmPerPx);
  const heightMm = roundTo10(input.box.height * mmPerPx);
  if (widthMm <= 0 || heightMm <= 0) return null;
  return { widthMm, heightMm };
}

export const formatEstimate = (size: { widthMm: number; heightMm: number }) => `About ${size.widthMm} × ${size.heightMm} mm (estimate)`;
