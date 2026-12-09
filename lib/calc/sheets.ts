/** Sheet materials (ACM, acrylic, polycarbonate, corflute, PVC foam, solid aluminium): count by fit, not by area. */

type Rect = { x: number; y: number; w: number; h: number };
const EPS = 1e-9;

/**
 * Guillotine packing: biggest pieces first, each into the free space that leaves the least over,
 * turning 90° if needed. Each cut splits the leftover space into two straight-cut rectangles.
 */
export function sheetsNeeded(
  pieces: { widthMm: number; heightMm: number; qty: number }[],
  sheet: { widthMm: number; heightMm: number },
): { sheets: number; oversize: { widthMm: number; heightMm: number }[] } {
  const all: { w: number; h: number }[] = [];
  const oversize: { widthMm: number; heightMm: number }[] = [];
  for (const p of pieces) {
    const fits =
      (p.widthMm <= sheet.widthMm + EPS && p.heightMm <= sheet.heightMm + EPS) ||
      (p.heightMm <= sheet.widthMm + EPS && p.widthMm <= sheet.heightMm + EPS);
    if (!fits) {
      oversize.push({ widthMm: p.widthMm, heightMm: p.heightMm });
      continue;
    }
    for (let i = 0; i < p.qty; i++) all.push({ w: p.widthMm, h: p.heightMm });
  }
  all.sort((a, b) => b.w * b.h - a.w * a.h || Math.max(b.w, b.h) - Math.max(a.w, a.h));

  const sheets: Rect[][] = [];
  for (const piece of all) {
    let best: { s: number; i: number; w: number; h: number; left: number } | null = null;
    for (let s = 0; s < sheets.length; s++) {
      sheets[s].forEach((f, i) => {
        for (const [w, h] of [
          [piece.w, piece.h],
          [piece.h, piece.w],
        ]) {
          if (w <= f.w + EPS && h <= f.h + EPS) {
            const left = Math.min(f.w - w, f.h - h);
            if (!best || left < best.left) best = { s, i, w, h, left };
          }
        }
      });
    }
    if (!best) {
      sheets.push([{ x: 0, y: 0, w: sheet.widthMm, h: sheet.heightMm }]);
      const s = sheets.length - 1;
      const f = sheets[s][0];
      const [w, h] = piece.w <= f.w + EPS && piece.h <= f.h + EPS ? [piece.w, piece.h] : [piece.h, piece.w];
      best = { s, i: 0, w, h, left: 0 };
    }
    const b = best as { s: number; i: number; w: number; h: number };
    const free = sheets[b.s][b.i];
    sheets[b.s].splice(b.i, 1);
    // Split along the shorter leftover so the bigger offcut stays usable.
    const rightW = free.w - b.w;
    const topH = free.h - b.h;
    if (rightW > topH) {
      if (rightW > EPS) sheets[b.s].push({ x: free.x + b.w, y: free.y, w: rightW, h: free.h });
      if (topH > EPS) sheets[b.s].push({ x: free.x, y: free.y + b.h, w: b.w, h: topH });
    } else {
      if (topH > EPS) sheets[b.s].push({ x: free.x, y: free.y + b.h, w: free.w, h: topH });
      if (rightW > EPS) sheets[b.s].push({ x: free.x + b.w, y: free.y, w: rightW, h: b.h });
    }
  }
  return { sheets: sheets.length, oversize };
}
