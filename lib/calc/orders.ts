/** Money is always whole minor units (cents). */
export function lineTotalMinor(qty: number, unitPriceMinor: number): number {
  return Math.round(qty * unitPriceMinor);
}

export type JobMaterialLine = {
  id: string;
  jobId: string;
  productId: string;
  supplierId: string;
  qty: number;
  unit: string;
  unitPriceMinor: number;
  inRack: boolean;
};

export type DraftOrder = {
  supplierId: string;
  lines: { productId: string; qty: number; unit: string; unitPriceMinor: number; lineTotalMinor: number; jobMaterialIds: string[] }[];
};

/** Lines already in the rack are left out; the rest become one order per supplier, one line per product. */
export function groupIntoOrders(lines: JobMaterialLine[]): DraftOrder[] {
  const bySupplier = new Map<string, DraftOrder>();
  for (const l of lines) {
    if (l.inRack) continue;
    let order = bySupplier.get(l.supplierId);
    if (!order) bySupplier.set(l.supplierId, (order = { supplierId: l.supplierId, lines: [] }));
    const existing = order.lines.find((x) => x.productId === l.productId && x.unit === l.unit);
    if (existing) {
      existing.qty = Math.round((existing.qty + l.qty) * 1000) / 1000;
      existing.jobMaterialIds.push(l.id);
      existing.lineTotalMinor = lineTotalMinor(existing.qty, existing.unitPriceMinor);
    } else {
      order.lines.push({
        productId: l.productId,
        qty: l.qty,
        unit: l.unit,
        unitPriceMinor: l.unitPriceMinor,
        lineTotalMinor: lineTotalMinor(l.qty, l.unitPriceMinor),
        jobMaterialIds: [l.id],
      });
    }
  }
  return [...bySupplier.values()];
}
