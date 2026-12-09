import { describe, expect, it } from "vitest";
import { mailtoLink, orderRef, supplierOrderEmail } from "@/lib/materials/order-email";

const order = {
  shopName: "Iguana Signs",
  shopAddress: "1 Test St, Brisbane",
  supplierName: "Sign Supplies Co",
  orderRef: "PO-ABC123",
  notes: null,
  lines: [
    { name: "Cast vinyl white", code: "951-010", colour: null, qty: 12.5, unit: "lm" },
    { name: "ACM 3 mm <white>", code: null, colour: "White", qty: 3, unit: "sheet" },
  ],
};

describe("supplier order email", () => {
  it("lists every line with quantity and code, and no prices", () => {
    const e = supplierOrderEmail(order);
    expect(e.subject).toBe("Order PO-ABC123 from Iguana Signs");
    expect(e.text).toContain("- 12.5 m x Cast vinyl white (code 951-010)");
    expect(e.text).toContain("- 3 sheets x ACM 3 mm <white> (White)");
    expect(e.text).toContain("Deliver to: 1 Test St, Brisbane");
    expect(e.text).not.toMatch(/\$/);
  });
  it("escapes names in the HTML version", () => {
    expect(supplierOrderEmail(order).html).toContain("ACM 3 mm &lt;white&gt;");
  });
  it("makes a short readable order reference", () => {
    expect(orderRef("0f3a9c1e-2b44-4c55-8d66-77e8f9a0b1c2")).toBe("PO-0F3A9C");
  });
  it("builds a mailto link that opens the shop's email app", () => {
    const link = mailtoLink("orders@sup.com", supplierOrderEmail(order));
    expect(link.startsWith("mailto:orders%40sup.com?subject=Order%20PO-ABC123")).toBe(true);
    expect(decodeURIComponent(link)).toContain("12.5 m x Cast vinyl white");
  });
});
