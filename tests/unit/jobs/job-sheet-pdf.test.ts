import { describe, expect, it } from "vitest";
import { PDFDocument, PDFRawStream, decodePDFRawStream } from "pdf-lib";
import { buildJobSheetPdf, formatDueDate, placementLine, proofSourceLine, type JobSheetInput } from "@/lib/jobs/job-sheet-pdf";
import { mmToPt } from "@/lib/proofs/scale";

// A 1×1 PNG
const PNG = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));

const input = (over: Partial<JobSheetInput> = {}): JobSheetInput => ({
  shop: { name: "Demo Signs", units: "mm" },
  job: {
    number: "J-2026-0001",
    title: "Shopfront signs",
    status: "in_production",
    dueDate: "2026-12-18",
    isOutdoor: true,
    isCurved: false,
    notes: "Ladder needed.\nCall Jane 30 minutes before arriving.",
  },
  customer: { name: "Bean There Cafe", contactName: "Jane Citizen", phone: "0412 345 678" },
  site: { address: "12 Main St, Brisbane QLD 4000", notes: "Park at the back" },
  proof: {
    revision: "B",
    approved: true,
    items: [
      {
        name: "Fascia sign",
        widthMm: 2400,
        heightMm: 600,
        qty: 1,
        fixing: "Screw fixed to fascia",
        materials: [
          { name: "ACM 3mm white", coverage: "backing", colourCode: null },
          { name: "Oracal 651", coverage: "lettering", colourCode: "070 Black" },
        ],
      },
      { name: "Window decal", widthMm: 800, heightMm: 300, qty: 2, fixing: null, materials: [] },
    ],
  },
  image: PNG,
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

describe("job sheet PDF", () => {
  it("a normal job is one A4 page with the job number, signs and colour codes", async () => {
    const bytes = await buildJobSheetPdf(input());
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBeCloseTo(mmToPt(210));
    expect(height).toBeCloseTo(mmToPt(297));
    expect(doc.getTitle()).toBe("Job sheet J-2026-0001");
    const text = await pdfText(bytes);
    expect(text).toContain("J-2026-0001");
    expect(text).toContain("In production");
    expect(text).toContain("0412 345 678");
    expect(text).toContain("12 Main St, Brisbane QLD 4000");
    expect(text).toContain("Fri, 18 Dec 2026");
    expect(text).toContain("Outdoor, flat surface");
    expect(text).toContain("From proof Rev B (approved by the customer)");
    expect(text).toContain("Fascia sign × 1: 2400 × 600 mm");
    expect(text).toContain("Oracal 651 (lettering): 070 Black");
    expect(text).toContain("Call Jane 30 minutes before arriving.");
  });

  it("never shows a dollar sign", async () => {
    const text = await pdfText(await buildJobSheetPdf(input()));
    expect(text.length).toBeGreaterThan(0);
    expect(text).not.toContain("$");
  });

  it("works with no proof, no image, no site and no due date", async () => {
    const bytes = await buildJobSheetPdf(input({ proof: null, image: null, site: null, job: { ...input().job, dueDate: null, notes: null } }));
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    const text = await pdfText(bytes);
    expect(text).toContain("J-2026-0001");
    expect(text).toContain("No proof yet");
    expect(text).toContain("No site set");
    expect(text).toContain("No due date");
    expect(text).not.toContain("$");
  });

  it("leaves off an image that isn't PNG or JPG instead of failing", async () => {
    const bytes = await buildJobSheetPdf(input({ image: new Uint8Array([1, 2, 3, 4]) }));
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
  });

  it("runs onto more pages rather than cutting signs off", async () => {
    const items = Array.from({ length: 40 }, (_, i) => ({ ...input().proof!.items[0], name: `Sign ${i + 1}` }));
    const bytes = await buildJobSheetPdf(input({ proof: { revision: "C", approved: false, items } }));
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(1);
    const text = await pdfText(bytes);
    expect(text).toContain("Sign 40 × 1");
    expect(text).toContain(`page 1 of ${doc.getPageCount()}`);
  });

  it("says which proof the signs come from", () => {
    expect(proofSourceLine({ revision: "C", approved: false, items: [] })).toBe("From proof Rev C (latest, NOT approved yet)");
    expect(placementLine({ isOutdoor: false, isCurved: true })).toBe("Indoor, curved surface");
    expect(formatDueDate("2027-01-04")).toBe("Mon, 4 Jan 2027");
  });
});
