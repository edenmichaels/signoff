import { describe, expect, it } from "vitest";
import { groupIntoOrders, lineTotalMinor } from "@/lib/calc/orders";

const line = (o: Partial<Parameters<typeof groupIntoOrders>[0][number]>) => ({
  id: "x",
  jobId: "j1",
  productId: "p1",
  supplierId: "s1",
  qty: 1,
  unit: "lm",
  unitPriceMinor: 1000,
  inRack: false,
  ...o,
});

describe("rack check and orders", () => {
  it("rack-ticked lines don't go on the order", () => {
    const orders = groupIntoOrders([line({ id: "a", inRack: true }), line({ id: "b", productId: "p2" })]);
    expect(orders).toHaveLength(1);
    expect(orders[0].lines.map((l) => l.productId)).toEqual(["p2"]);
  });
  it("one draft order per supplier", () => {
    const orders = groupIntoOrders([line({ id: "a" }), line({ id: "b", supplierId: "s2", productId: "p9" })]);
    expect(orders.map((o) => o.supplierId).sort()).toEqual(["s1", "s2"]);
  });
  it("two jobs needing the same product from one supplier merge into one line", () => {
    const orders = groupIntoOrders([line({ id: "a", jobId: "j1", qty: 2.4 }), line({ id: "b", jobId: "j2", qty: 1.1 })]);
    expect(orders).toHaveLength(1);
    expect(orders[0].lines).toHaveLength(1);
    expect(orders[0].lines[0].qty).toBeCloseTo(3.5);
    expect(orders[0].lines[0].jobMaterialIds).toEqual(["a", "b"]);
    expect(orders[0].lines[0].lineTotalMinor).toBe(3500);
  });
  it("money stays in whole cents", () => {
    expect(lineTotalMinor(3, 333)).toBe(999);
    expect(lineTotalMinor(2.4, 1299)).toBe(3118); // 3117.6 → 3118
    expect(Number.isInteger(lineTotalMinor(0.1, 1))).toBe(true);
  });
});
