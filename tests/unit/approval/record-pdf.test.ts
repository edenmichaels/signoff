import { describe, expect, it } from "vitest";
import { PDFDocument, PDFName, PDFRawStream, StandardFonts, decodePDFRawStream } from "pdf-lib";
import { answerHeadline, buildApprovalRecordPdf, formatRecordTime, wrapHard, type ApprovalRecordInput } from "@/lib/approval/record-pdf";
import { mmToPt } from "@/lib/proofs/scale";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const input = (revisionCount = 2): ApprovalRecordInput => ({
  shop: { name: "Demo Signs" },
  job: { number: "J-2026-0001", title: "Shopfront signs" },
  customer: "Bean There Cafe",
  disclaimer: "Colours on screen are approximate. Check spelling carefully.",
  madeAt: "2026-12-10T04:00:00Z",
  revisions: Array.from({ length: revisionCount }, (_, i) => {
    const last = i === revisionCount - 1;
    return {
      revision: String.fromCharCode(65 + i),
      sentAt: "2026-12-08T23:15:00Z",
      views: 2,
      answers: [
        last
          ? { action: "approved", customerName: "Jane Citizen", at: "2026-12-09T01:30:00Z", ip: "203.0.113.7", userAgent: UA, comment: null }
          : {
              action: "changes_requested",
              customerName: "Jane Citizen",
              at: "2026-12-09T00:10:00Z",
              ip: "203.0.113.7",
              userAgent: UA,
              comment: "Please make the phone number bigger.\nAnd use our new logo.",
            },
      ],
    };
  }),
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

describe("approval record PDF", () => {
  it("a normal job is one A4 page with the approver's name", async () => {
    const bytes = await buildApprovalRecordPdf(input());
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBeCloseTo(mmToPt(210));
    expect(height).toBeCloseTo(mmToPt(297));
    expect(doc.getTitle()).toBe("Approval record J-2026-0001");
    const text = await pdfText(bytes);
    expect(text).toContain("Approved by Jane Citizen");
    expect(text).toContain("Changes asked for by Jane Citizen");
    expect(text).toContain("Please make the phone number bigger.");
    expect(text).toContain("IP address: 203.0.113.7");
    expect(text).toContain("Colours on screen are approximate.");
  });

  it("many revisions run onto more pages instead of off the bottom", async () => {
    const bytes = await buildApprovalRecordPdf(input(14));
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(1);
    const text = await pdfText(bytes);
    expect(text).toContain("Approved by Jane Citizen");
    expect(text).toContain(`page ${doc.getPageCount()} of ${doc.getPageCount()}`);
  });

  it("shows times in Brisbane time", () => {
    expect(formatRecordTime("2026-12-09T01:30:00Z")).toMatch(/^9 Dec 2026, 11:30\sam$/);
  });

  it("words the answer plainly, with or without a name", () => {
    expect(answerHeadline({ action: "approved", customerName: " Jane Citizen " })).toBe("Approved by Jane Citizen");
    expect(answerHeadline({ action: "changes_requested", customerName: null })).toBe("Changes asked for");
  });

  it("odd characters in names and comments don't break it", async () => {
    const odd = input(1);
    odd.revisions[0].answers[0] = { ...odd.revisions[0].answers[0], customerName: "Zoë ★ Ng", comment: "Use “our” 🎨 colours" };
    await expect(buildApprovalRecordPdf(odd)).resolves.toBeInstanceOf(Uint8Array);
  });

  it("breaks a long unbroken browser string or comment so every line fits the page", async () => {
    const long = "Q".repeat(300);
    const font = await (await PDFDocument.create()).embedFont(StandardFonts.Helvetica);
    const lines = wrapHard(`Browser: ${long}`, font, 9, 400);
    expect(lines.length).toBeGreaterThan(1);
    for (const l of lines) expect(font.widthOfTextAtSize(l, 9)).toBeLessThanOrEqual(400);
    expect(lines.join("").replace("Browser:", "")).toBe(long);

    const odd = input(1);
    odd.revisions[0].answers[0] = { ...odd.revisions[0].answers[0], userAgent: long, comment: "Z".repeat(300) };
    const text = await pdfText(await buildApprovalRecordPdf(odd));
    expect(text.replace(/[^Q]/g, "")).toHaveLength(300);
    expect(text.replace(/[^Z]/g, "")).toHaveLength(300);
  });

  describe("customer sign-off on site", () => {
    // A 1 × 1 PNG, standing in for the finger signature.
    const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
    const imageCount = async (bytes: Uint8Array) => {
      const doc = await PDFDocument.load(bytes);
      return doc.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image")).length;
    };

    it("leaves the record exactly as before when there's no sign-off", async () => {
      const plain = await buildApprovalRecordPdf(input());
      const withNull = await buildApprovalRecordPdf({ ...input(), signoff: null });
      expect(await pdfText(withNull)).toBe(await pdfText(plain));
      expect(await pdfText(plain)).not.toContain("sign-off");
      expect(await imageCount(plain)).toBe(0);
    });

    it("adds the name, date and time, the approved revision and the signature", async () => {
      const bytes = await buildApprovalRecordPdf({
        ...input(),
        signoff: { name: " Jane Citizen ", at: "2026-12-15T03:45:00Z", revision: "B", signature: new Uint8Array(PNG) },
      });
      const text = await pdfText(bytes);
      expect(text).toContain("Customer sign-off on site");
      expect(text).toContain("Installed as per approved proof Rev B");
      expect(text).toContain("Signed by Jane Citizen");
      expect(text).toMatch(/15 Dec 2026, 1:45\spm/);
      expect(await imageCount(bytes)).toBeGreaterThan(0);
      expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
    });

    it("still makes the record when the signature picture is missing or broken", async () => {
      const broken = await buildApprovalRecordPdf({
        ...input(),
        signoff: { name: "Jane Citizen", at: "2026-12-15T03:45:00Z", revision: null, signature: new Uint8Array([1, 2, 3]) },
      });
      const text = await pdfText(broken);
      expect(text).toContain("Installed as per the job sheet");
      expect(text).toContain("Signature: couldn't be loaded");
    });
  });
});
