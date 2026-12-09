/** Aluminium lengths: pack cuts onto stock lengths, first-fit decreasing, with a saw kerf per cut. */
export function lengthsNeeded(
  cuts: { lengthMm: number; qty: number }[],
  stock: { stockMm: number; kerfMm: number },
): { lengths: number; oversize: number[] } {
  const all: number[] = [];
  const oversize: number[] = [];
  for (const c of cuts) {
    if (c.lengthMm > stock.stockMm) {
      oversize.push(c.lengthMm);
      continue;
    }
    for (let i = 0; i < c.qty; i++) all.push(c.lengthMm);
  }
  all.sort((a, b) => b - a);
  const used: number[] = [];
  for (const cut of all) {
    const need = cut + stock.kerfMm;
    const i = used.findIndex((u) => u + need <= stock.stockMm);
    if (i >= 0) used[i] += need;
    else used.push(Math.min(need, stock.stockMm));
  }
  return { lengths: used.length, oversize };
}
