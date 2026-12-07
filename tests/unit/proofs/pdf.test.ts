import { describe, expect, it } from "vitest";
import { PDFDocument, PDFName, PDFNumber, rgb } from "pdf-lib";
import { buildProofPdf, type ProofPdfInput } from "@/lib/proofs/pdf";
import { mmToPt } from "@/lib/proofs/scale";

async function vectorArtwork(widthMm: number, heightMm: number) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([mmToPt(widthMm), mmToPt(heightMm)]);
  page.drawRectangle({ x: 0, y: 0, width: page.getWidth(), height: page.getHeight(), color: rgb(0.76, 0.25, 0.05) });
  return doc.save();
}

async function baseInput(widthMm = 2400, heightMm = 600): Promise<ProofPdfInput> {
  return {
    artwork: { kind: "pdf", bytes: await vectorArtwork(widthMm, heightMm) },
    artworkSizeMm: { widthMm, heightMm },
    mockup: null,
    logo: null,
    titleBlock: {
      shopName: "Demo Signs",
      shopAddress: "1 Main St",
      fields: [
        { label: "Job", value: "J-2026-0001" },
        { label: "Revision", value: "Rev A" },
      ],
      items: [{ name: "Fascia", size: `${widthMm} × ${heightMm} mm`, qty: "× 1", fixing: "Rivnuts", materials: ["ACM 3 mm (backing)"] }],
      disclaimer: "Colours on screen are approximate.",
    },
    jobTitle: "Shopfront fascia",
  };
}

describe("proof PDF", () => {
  it("a 2400 × 600 mm sign exports at exactly that size", async () => {
    const bytes = await buildProofPdf(await baseInput());
    const doc = await PDFDocument.load(bytes);
    const fullSize = doc.getPage(doc.getPageCount() - 1);
    expect(fullSize.getWidth()).toBeCloseTo(mmToPt(2400), 2);
    expect(fullSize.getHeight()).toBeCloseTo(mmToPt(600), 2);
  });

  it("starts with an A3 landscape proof sheet", async () => {
    const doc = await PDFDocument.load(await buildProofPdf(await baseInput()));
    const sheet = doc.getPage(0);
    expect(sheet.getWidth()).toBeCloseTo(mmToPt(420), 1);
    expect(sheet.getHeight()).toBeCloseTo(mmToPt(297), 1);
  });

  it("adds a mock-up page when there is a site photo", async () => {
    const input = await baseInput();
    const png = Uint8Array.from(
      Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
        "base64",
      ),
    );
    input.mockup = { photo: { kind: "png", bytes: png }, placement: { x: 0.1, y: 0.2, width: 0.5, rotation: 0 } };
    const doc = await PDFDocument.load(await buildProofPdf(input));
    expect(doc.getPageCount()).toBe(3);
  });

  it("signs bigger than a PDF page allows (5.08 m) still export at true size using PDF user units", async () => {
    const bytes = await buildProofPdf(await baseInput(12000, 1200));
    const doc = await PDFDocument.load(bytes);
    const page = doc.getPage(doc.getPageCount() - 1);
    const unit = page.node.get(PDFName.of("UserUnit"));
    const scale = unit instanceof PDFNumber ? unit.asNumber() : 1;
    expect(scale).toBeGreaterThan(1);
    expect(page.getWidth() * scale).toBeCloseTo(mmToPt(12000), 0);
    expect(page.getHeight() * scale).toBeCloseTo(mmToPt(1200), 0);
  });
});

describe("proofSheetScale", () => {
  it("picks the same standard scale the A3 sheet uses", async () => {
    const { proofSheetScale } = await import("@/lib/proofs/pdf");
    expect(proofSheetScale({ widthMm: 2400, heightMm: 600 })).toBe(10);
    expect(proofSheetScale({ widthMm: 200, heightMm: 100 })).toBe(1);
    expect(proofSheetScale({ widthMm: 12000, heightMm: 900 })).toBe(50);
  });
});
