import { roundUpTenth, type RollSpec } from "./roll";

/**
 * Cut vinyl when the exact cut layout isn't known: the covered share of the sign face,
 * turned into linear metres of the roll's usable width, plus waste, rounded up to 0.1 m.
 */
export function cutVinylMetres(
  face: { widthMm: number; heightMm: number; qty: number },
  coveragePct: number,
  spec: Pick<RollSpec, "usableWidthMm" | "wastePct">,
): number {
  const areaMm2 = face.widthMm * face.heightMm * face.qty * (coveragePct / 100);
  const metres = areaMm2 / spec.usableWidthMm / 1000;
  return roundUpTenth(metres * (1 + spec.wastePct / 100));
}
