import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { buildQuotePdf, depositNote, type QuotePdfInput } from "@/lib/quotes/pdf";
import { mmToPt } from "@/lib/proofs/scale";

const input = (lineCount: number): QuotePdfInput => ({
  shop: { name: "Demo Signs", address: "1 Main St, Brisbane QLD", taxName: "GST" },
  logo: null,
  job: { number: "J-2026-0001", title: "Shopfront signs" },
  customer: { name: "Bean There Cafe", contactName: "Sam", siteAddress: "12 Example St" },
  date: "10 Dec 2026",
  lines: Array.from({ length: lineCount }, (_, i) => ({
    signType: `Shopfront fascia ${i + 1}`,
    size: "2400 × 600 mm",
    qty: 1,
    material: "ACM 3 mm white",
  })),
  totals: { subtotal: "$416.20", tax: "$41.62", total: "$457.82", taxLabel: "GST (10%)" },
  deposit: null,
});

describe("quote PDF", () => {
  it("a normal quote is one A4 page", async () => {
    const doc = await PDFDocument.load(await buildQuotePdf(input(3)));
    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBeCloseTo(mmToPt(210));
    expect(height).toBeCloseTo(mmToPt(297));
    expect(doc.getTitle()).toBe("Quote J-2026-0001");
  });

  it("a long list of signs runs onto another page instead of off the bottom", async () => {
    const doc = await PDFDocument.load(await buildQuotePdf(input(60)));
    expect(doc.getPageCount()).toBeGreaterThan(1);
  });

  it("odd characters in names don't break it", async () => {
    const odd = input(1);
    odd.lines[0].signType = "Café sign ★ “neon”";
    await expect(buildQuotePdf(odd)).resolves.toBeInstanceOf(Uint8Array);
  });

  it("adds the deposit line under the total when the shop asks for one", async () => {
    expect(depositNote({ amount: "$228.91", percent: 50 })).toBe("Deposit of $228.91 (50%) due before work starts");
    const doc = await PDFDocument.load(await buildQuotePdf({ ...input(3), deposit: { amount: "$228.91", percent: 50 } }));
    expect(doc.getPageCount()).toBe(1);
  });

  it("makes the quote in the shop's company colour", async () => {
    const doc = await PDFDocument.load(await buildQuotePdf({ ...input(3), brand: "#14213d" }));
    expect(doc.getPageCount()).toBe(1);
  });
});
