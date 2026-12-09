/** Roll materials: vinyl, print media, laminates, wrap and window films. Pure maths, mm in, metres out. */

export type Piece = { widthMm: number; heightMm: number; qty: number };
export type RollSpec = { usableWidthMm: number; wastePct: number; rollLengthM?: number | null };

const EPS = 1e-9;

export function roundUpTenth(metres: number): number {
  if (metres <= 0) return 0;
  return Math.ceil(metres * 10 - EPS) / 10;
}

type Placed = { across: number; along: number };

/** How one piece sits on the roll: the orientation that uses the least roll length, or panels if too wide. */
function place(p: { widthMm: number; heightMm: number }, rollW: number): { placed: Placed[]; panelled: boolean } {
  const options: Placed[] = [];
  if (p.widthMm <= rollW + EPS) options.push({ across: p.widthMm, along: p.heightMm });
  if (p.heightMm <= rollW + EPS) options.push({ across: p.heightMm, along: p.widthMm });
  if (options.length) {
    options.sort((a, b) => a.along - b.along);
    return { placed: [options[0]], panelled: false };
  }
  // Too wide both ways: cut into full-width strips (panels), whichever way uses less roll.
  const stripsA = Math.ceil(p.widthMm / rollW);
  const stripsB = Math.ceil(p.heightMm / rollW);
  const a = stripsA * p.heightMm;
  const b = stripsB * p.widthMm;
  const [strips, along] = a <= b ? [stripsA, p.heightMm] : [stripsB, p.widthMm];
  return { placed: Array.from({ length: strips }, () => ({ across: rollW, along })), panelled: true };
}

/**
 * Linear metres for a set of pieces. Each piece is turned if that uses less roll, then
 * pieces are laid side by side across the usable width in rows (tallest first).
 * Waste % is added, then rounded up to 0.1 m. Products sold by the roll also get whole rolls.
 */
export function rollMaterial(pieces: Piece[], spec: RollSpec): { metres: number; rolls: number | null; panelled: boolean } {
  const rollW = spec.usableWidthMm;
  let panelled = false;
  const placed: Placed[] = [];
  for (const p of pieces) {
    const r = place(p, rollW);
    panelled ||= r.panelled;
    for (let i = 0; i < p.qty; i++) placed.push(...r.placed);
  }
  placed.sort((a, b) => b.along - a.along || b.across - a.across);

  // Rows across the roll (first fit, by decreasing length along the roll).
  const rows: { used: number; along: number }[] = [];
  for (const p of placed) {
    const row = rows.find((r) => r.used + p.across <= rollW + EPS);
    if (row) row.used += p.across;
    else rows.push({ used: p.across, along: p.along });
  }
  const mm = rows.reduce((sum, r) => sum + r.along, 0);
  const metres = roundUpTenth((mm / 1000) * (1 + spec.wastePct / 100));
  const rolls = spec.rollLengthM ? Math.ceil(metres / spec.rollLengthM - EPS) : null;
  return { metres, rolls, panelled };
}
