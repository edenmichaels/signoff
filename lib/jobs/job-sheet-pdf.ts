import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import { formatRecordTime, wrapHard } from "@/lib/approval/record-pdf";
import type { Units } from "@/lib/calc/units";
import { pdfSafe, sniffImage } from "@/lib/proofs/pdf";
import { mmToPt } from "@/lib/proofs/scale";
import { formatSignItems, type TitleBlockInput } from "@/lib/proofs/title-block";
import { JOB_STATUS_LABELS, type JobStatus } from "./status";

/** Everything the workshop and installers need. Deliberately has no prices or quote data. */
export type JobSheetInput = {
  shop: { name: string; units: Units };
  job: {
    number: string;
    title: string;
    status: JobStatus;
    /** "YYYY-MM-DD", as stored. */
    dueDate: string | null;
    isOutdoor: boolean;
    isCurved: boolean;
    notes: string | null;
  };
  customer: { name: string; contactName: string | null; phone: string | null };
  site: { address: string; notes: string | null } | null;
  /** The approved proof revision, or else the latest one. Null when the job has no proof yet. */
  proof: { revision: string; approved: boolean; items: TitleBlockInput["items"] } | null;
  /** Proof preview as PNG or JPG bytes. Anything else is left off. */
  image: Uint8Array | ArrayBuffer | null;
  /** ISO date-time the sheet was printed. */
  madeAt: string;
};

const INK = rgb(0.11, 0.1, 0.09);
const MUTED = rgb(0.34, 0.33, 0.31);
const LINE = rgb(0.75, 0.74, 0.72);
const A4 = { w: mmToPt(210), h: mmToPt(297) };
const M = mmToPt(15);
const WIDTH = A4.w - 2 * M;
const FOOTER = 24;
const LABEL_W = mmToPt(30);
const IMAGE_MAX_H = mmToPt(85);
const IMAGE_MIN_H = mmToPt(45);

/** "2026-12-18" → "Fri, 18 Dec 2026". */
export function formatDueDate(date: string): string {
  return new Intl.DateTimeFormat("en-AU", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

/** Where the signs go, e.g. "Outdoor, curved surface". */
export function placementLine(job: Pick<JobSheetInput["job"], "isOutdoor" | "isCurved">): string {
  return `${job.isOutdoor ? "Outdoor" : "Indoor"}, ${job.isCurved ? "curved surface" : "flat surface"}`;
}

/** Which proof the sign list comes from. */
export function proofSourceLine(proof: JobSheetInput["proof"]): string {
  if (!proof) return "No proof yet, so there are no sign details. Check with the office.";
  return proof.approved ? `From proof Rev ${proof.revision} (approved by the customer)` : `From proof Rev ${proof.revision} (latest, NOT approved yet)`;
}

async function embedPreview(doc: PDFDocument, bytes: Uint8Array | ArrayBuffer | null): Promise<PDFImage | null> {
  if (!bytes) return null;
  const kind = sniffImage(bytes);
  if (kind === "png") return doc.embedPng(bytes);
  if (kind === "jpg") return doc.embedJpg(bytes);
  return null;
}

/** An A4 page writer that runs onto a new page when one fills up. Shared by the job sheet and the delivery docket. */
async function startSheet(title: string) {
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(title));
  doc.setCreator("SignOff");
  const fonts = { regular: await doc.embedFont(StandardFonts.Helvetica), bold: await doc.embedFont(StandardFonts.HelveticaBold) };
  const at: { page: PDFPage; y: number } = { page: doc.addPage([A4.w, A4.h]), y: A4.h - M };

  const room = (height: number) => {
    if (at.y - height < M + FOOTER) {
      at.page = doc.addPage([A4.w, A4.h]);
      at.y = A4.h - M;
    }
  };
  const para = (s: string, font: PDFFont, size: number, opts: { color?: typeof INK; indent?: number; gap?: number } = {}) => {
    const indent = opts.indent ?? 0;
    const lead = size + 3;
    for (const line of wrapHard(s, font, size, WIDTH - indent)) {
      room(lead);
      at.y -= lead;
      at.page.drawText(line, { x: M + indent, y: at.y, size, font, color: opts.color ?? INK });
    }
    at.y -= opts.gap ?? 0;
  };
  /** A label on the left and its value wrapped beside it. */
  const field = (label: string, value: string) => {
    const size = 11;
    const lead = size + 4;
    const lines = wrapHard(value, fonts.regular, size, WIDTH - LABEL_W);
    lines.forEach((line, i) => {
      room(lead);
      at.y -= lead;
      if (i === 0) at.page.drawText(pdfSafe(label), { x: M, y: at.y, size, font: fonts.bold, color: MUTED });
      at.page.drawText(line, { x: M + LABEL_W, y: at.y, size, font: fonts.regular, color: INK });
    });
  };
  const rule = (thickness = 0.5) => {
    room(10);
    at.y -= 6;
    at.page.drawLine({ start: { x: M, y: at.y }, end: { x: A4.w - M, y: at.y }, thickness, color: LINE });
    at.y -= 4;
  };
  const heading = (s: string) => {
    room(50); // keep a heading with its first lines
    at.y -= 6;
    para(s, fonts.bold, 13, { gap: 2 });
  };
  /** "J-2026-0001 job sheet - printed ... - page 1 of 2" on every page. */
  const footers = (label: string, madeAt: string) => {
    const pages = doc.getPages();
    pages.forEach((p, i) => {
      const footer = pdfSafe(`${label} - printed ${formatRecordTime(madeAt)} - page ${i + 1} of ${pages.length}`);
      p.drawText(footer, { x: M, y: M, size: 8, font: fonts.regular, color: MUTED });
    });
  };
  return { doc, fonts, at, room, para, field, rule, heading, footers };
}

/**
 * A plain A4 job sheet for the workshop and installers: job, customer, site, due date,
 * where the signs go, the signs with sizes, fixings and colour codes, notes and the proof preview.
 * Never shows prices. Normally one page; very long jobs run onto more pages.
 */
export async function buildJobSheetPdf(input: JobSheetInput): Promise<Uint8Array> {
  const { doc, fonts, at, room, para, field, rule, heading, footers } = await startSheet(`Job sheet ${input.job.number}`);
  const image = await embedPreview(doc, input.image);

  // Heading.
  para("JOB SHEET", fonts.bold, 20, { gap: 2 });
  para(input.shop.name, fonts.bold, 11, { color: MUTED, gap: 8 });
  para(input.job.number, fonts.bold, 16, { gap: 1 });
  para(input.job.title, fonts.bold, 13, { gap: 4 });
  rule(1);

  const customer = [input.customer.name, input.customer.contactName].map((v) => v?.trim()).filter(Boolean).join(", ");
  field("Status", JOB_STATUS_LABELS[input.job.status]);
  field("Customer", customer || "Not set");
  field("Phone", input.customer.phone?.trim() || "Not recorded");
  field("Site", input.site?.address.trim() || "No site set");
  if (input.site?.notes?.trim()) field("Site notes", input.site.notes.trim());
  field("Due", input.job.dueDate ? formatDueDate(input.job.dueDate) : "No due date");
  field("Where", placementLine(input.job));
  rule();

  if (image) {
    const fit = (maxH: number) => Math.min(WIDTH / image.width, maxH / image.height);
    // Shrink the picture to fit what's left of the page, but not below a useful size.
    const left = at.y - (M + FOOTER) - 20;
    const maxH = left >= IMAGE_MIN_H ? Math.min(IMAGE_MAX_H, left) : IMAGE_MAX_H;
    const ratio = fit(maxH);
    const w = image.width * ratio;
    const h = image.height * ratio;
    room(h + 12);
    at.y -= h + 6;
    at.page.drawImage(image, { x: M + (WIDTH - w) / 2, y: at.y, width: w, height: h });
    at.page.drawRectangle({ x: M + (WIDTH - w) / 2, y: at.y, width: w, height: h, borderColor: LINE, borderWidth: 0.5 });
    at.y -= 6;
  }

  heading("Signs");
  para(proofSourceLine(input.proof), fonts.regular, 10, { color: MUTED, gap: 2 });
  const items = input.proof ? formatSignItems(input.proof.items, input.shop.units) : [];
  if (input.proof && items.length === 0) para("No signs listed on this proof.", fonts.regular, 10, { color: MUTED });
  for (const item of items) {
    room(40);
    at.y -= 4;
    para(`${item.name} ${item.qty}: ${item.size}`, fonts.bold, 11);
    para(`Fixing: ${item.fixing?.trim() || "not set"}`, fonts.regular, 10, { indent: 10 });
    if (item.materials.length === 0) para("No materials listed.", fonts.regular, 10, { indent: 10, color: MUTED });
    for (const m of item.materials) para(`- ${m}`, fonts.regular, 10, { indent: 10 });
  }

  if (input.job.notes?.trim()) {
    rule();
    heading("Notes");
    for (const line of input.job.notes.split(/\r?\n/).filter((l) => l.trim())) para(line, fonts.regular, 10);
  }

  footers(`${input.job.number} job sheet`, input.madeAt);
  return doc.save();
}

/** Signature lines on the delivery docket, filled in by hand on site. */
export const DOCKET_SIGN_LINES = ["Received by", "Signature", "Date"] as const;

/**
 * A plain A4 delivery docket the customer signs when the signs arrive: job, customer, site,
 * the signs and quantities, then "Received by / Signature / Date" lines. Never shows prices.
 */
export async function buildDeliveryDocketPdf(input: Omit<JobSheetInput, "image">): Promise<Uint8Array> {
  const { doc, fonts, at, room, para, field, rule, heading, footers } = await startSheet(`Delivery docket ${input.job.number}`);

  para("DELIVERY DOCKET", fonts.bold, 20, { gap: 2 });
  para(input.shop.name, fonts.bold, 11, { color: MUTED, gap: 8 });
  para(input.job.number, fonts.bold, 16, { gap: 1 });
  para(input.job.title, fonts.bold, 13, { gap: 4 });
  rule(1);

  const customer = [input.customer.name, input.customer.contactName].map((v) => v?.trim()).filter(Boolean).join(", ");
  field("Customer", customer || "Not set");
  field("Phone", input.customer.phone?.trim() || "Not recorded");
  field("Site", input.site?.address.trim() || "No site set");
  rule();

  heading("Signs delivered");
  const items = input.proof ? formatSignItems(input.proof.items, input.shop.units) : [];
  if (items.length === 0) para("No signs listed. Write what was delivered below.", fonts.regular, 10, { color: MUTED });
  for (const item of items) para(`${item.name} ${item.qty}: ${item.size}`, fonts.regular, 11);

  // Room for the whole sign-off block so it never splits across pages.
  room(170);
  heading("Customer sign-off");
  para("I received the signs listed above in good condition.", fonts.regular, 10, { color: MUTED, gap: 6 });
  for (const label of DOCKET_SIGN_LINES) {
    at.y -= 34;
    at.page.drawText(label, { x: M, y: at.y, size: 11, font: fonts.bold, color: INK });
    at.page.drawLine({ start: { x: M + LABEL_W, y: at.y - 2 }, end: { x: A4.w - M, y: at.y - 2 }, thickness: 0.75, color: MUTED });
  }

  footers(`${input.job.number} delivery docket`, input.madeAt);
  return doc.save();
}
