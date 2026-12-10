import { describe, expect, it } from "vitest";
import { PDFDocument, PDFRawStream, decodePDFRawStream } from "pdf-lib";
import { buildDeliveryDocketPdf, DOCKET_SIGN_LINES, type JobSheetInput } from "@/lib/jobs/job-sheet-pdf";

const input = (over: Partial<Omit<JobSheetInput, "image">> = {}): Omit<JobSheetInput, "image"> => ({
  shop: { name: "Demo Signs", units: "mm" },
  job: { number: "J-2026-0001", title: "Shopfront signs", status: "in_production", dueDate: "2026-12-18", isOutdoor: true, isCurved: false, notes: null },
  customer: { name: "Bean There Cafe", contactName: "Jane Citizen", phone: "0412 345 678" },
  site: { address: "12 Main St, Brisbane QLD 4000", notes: null },
  proof: {
    revision: "B",
    approved: true,
    items: [
      { name: "Fascia sign", widthMm: 2400, heightMm: 600, qty: 1, fixing: "Screw fixed", materials: [{ name: "ACM 3mm white", coverage: "backing", colourCode: null }] },
      { name: "Window decal", widthMm: 800, heightMm: 300, qty: 2, fixing: null, materials: [] },
    ],
  },
  madeAt: "2026-12-10T04:00:00Z",
  ...over,
});

/** All text drawn in the PDF (pdf-lib writes standard-font text as hex strings). */
async function pdfText(bytes: Uint8Array): Promise<string> {
  const doc = await PDFDocument.load(bytes);
  let out = "";
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const content = Buffer.from(decodePDFRawStream(obj).decode()).toString("latin1");
    for (const m of content.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)) out += Buffer.from(m[1], "hex").toString("latin1") + "\n";
  }
  return out;
}

describe("delivery docket PDF", () => {
  it("is one A4 page titled Delivery docket with the signs, quantities and site", async () => {
    const bytes = await buildDeliveryDocketPdf(input());
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getTitle()).toBe("Delivery docket J-2026-0001");
    const text = await pdfText(bytes);
    expect(text).toContain("DELIVERY DOCKET");
    expect(text).toContain("12 Main St, Brisbane QLD 4000");
    expect(text).toContain("Fascia sign × 1: 2400 × 600 mm");
    expect(text).toContain("Window decal × 2: 800 × 300 mm");
    expect(text).not.toContain("ACM 3mm white");
  });

  it("has Received by, Signature and Date lines", async () => {
    expect(DOCKET_SIGN_LINES).toEqual(["Received by", "Signature", "Date"]);
    const lines = (await pdfText(await buildDeliveryDocketPdf(input()))).split("\n");
    for (const label of DOCKET_SIGN_LINES) expect(lines).toContain(label);
  });

  it("never shows a dollar sign", async () => {
    const text = await pdfText(await buildDeliveryDocketPdf(input()));
    expect(text.length).toBeGreaterThan(0);
    expect(text).not.toContain("$");
  });

  it("works with no proof and no site, and keeps the sign-off lines with many signs", async () => {
    const empty = await pdfText(await buildDeliveryDocketPdf(input({ proof: null, site: null })));
    expect(empty).toContain("No signs listed");
    expect(empty).toContain("No site set");
    const items = Array.from({ length: 50 }, (_, i) => ({ ...input().proof!.items[0], name: `Sign ${i + 1}` }));
    const bytes = await buildDeliveryDocketPdf(input({ proof: { revision: "C", approved: false, items } }));
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(1);
    const text = await pdfText(bytes);
    expect(text).toContain("Sign 50 × 1");
    expect(text).toContain("Received by");
  });
});
