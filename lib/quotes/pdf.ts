import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import { pdfBrand } from "@/lib/brand/colours";
import { pdfSafe, sniffImage, wrap } from "@/lib/proofs/pdf";
import { mmToPt } from "@/lib/proofs/scale";

export type QuotePdfInput = {
  shop: { name: string; address: string | null; taxName: string };
  logo: Uint8Array | ArrayBuffer | null;
  job: { number: string; title: string };
  customer: { name: string; contactName: string | null; siteAddress: string | null };
  date: string;
  lines: { signType: string; size: string; qty: number; material: string }[];
  /** Already formatted money, e.g. "$414.45". */
  totals: { subtotal: string; tax: string; total: string; taxLabel: string };
  /** Deposit asked before work starts, already formatted, or null when the shop doesn't ask for one. */
  deposit: { amount: string; percent: number } | null;
  /** The shop's main colour (#rrggbb) for the bar, heading and total line. Null or missing: black. */
  brand?: string | null;
};

/** The line under the total, e.g. "Deposit of $228.91 (50%) due before work starts". */
export function depositNote(deposit: { amount: string; percent: number }): string {
  return `Deposit of ${deposit.amount} (${deposit.percent}%) due before work starts`;
}

const INK = rgb(0.11, 0.1, 0.09);
const MUTED = rgb(0.34, 0.33, 0.31);
const LINE = rgb(0.75, 0.74, 0.72);
const A4 = { w: mmToPt(210), h: mmToPt(297) };
const M = mmToPt(15);
const ROW = 15;

type Fonts = { regular: PDFFont; bold: PDFFont };

function text(page: PDFPage, s: string, x: number, y: number, font: PDFFont, size: number, color = INK) {
  page.drawText(pdfSafe(s), { x, y, size, font, color });
}

function rightText(page: PDFPage, s: string, right: number, y: number, font: PDFFont, size: number, color = INK) {
  const safe = pdfSafe(s);
  page.drawText(safe, { x: right - font.widthOfTextAtSize(safe, size), y, size, font, color });
}

/** Column x positions: sign / size / qty / material. */
const COLS = { sign: M, size: M + mmToPt(62), qty: M + mmToPt(100), material: M + mmToPt(114) };
const WIDTHS = { sign: mmToPt(60), material: A4.w - M - (M + mmToPt(114)) };

type Brand = ReturnType<typeof pdfBrand>;

function header(page: PDFPage, fonts: Fonts, input: QuotePdfInput, logo: PDFImage | null, brand: Brand): number {
  // A bar of the shop's colour across the top edge.
  page.drawRectangle({ x: 0, y: A4.h - mmToPt(6), width: A4.w, height: mmToPt(6), color: rgb(...brand.fill) });
  let y = A4.h - M;
  if (logo) {
    const ratio = Math.min(mmToPt(50) / logo.width, mmToPt(22) / logo.height);
    page.drawImage(logo, { x: M, y: y - logo.height * ratio, width: logo.width * ratio, height: logo.height * ratio });
  } else {
    text(page, input.shop.name, M, y - 18, fonts.bold, 18);
  }
  const right = A4.w - M;
  rightText(page, "QUOTE", right, y - 20, fonts.bold, 22);
  rightText(page, input.shop.name, right, y - 36, fonts.bold, 10);
  if (input.shop.address) rightText(page, input.shop.address, right, y - 49, fonts.regular, 9, MUTED);
  y -= mmToPt(30);

  const half = A4.w / 2 - M - mmToPt(5);
  const block = (label: string, value: string, x: number, yy: number) => {
    text(page, label, x, yy, fonts.bold, 9, MUTED);
    wrap(value, fonts.regular, 11, half)
      .slice(0, 2)
      .forEach((l, i) => text(page, l, x, yy - 13 - i * 13, fonts.regular, 11));
  };
  block("For", input.customer.name, M, y);
  const extra = [input.customer.contactName, input.customer.siteAddress].filter((v): v is string => Boolean(v));
  const nameRows = Math.min(2, wrap(input.customer.name, fonts.regular, 11, half).length);
  extra.forEach((v, i) => text(page, wrap(v, fonts.regular, 10, half)[0] ?? "", M, y - 13 - nameRows * 13 - i * 13, fonts.regular, 10, MUTED));
  block("Job", `${input.job.number}: ${input.job.title}`, A4.w / 2, y);
  block("Date", input.date, A4.w / 2, y - 40);
  return y - mmToPt(22);
}

function tableHead(page: PDFPage, fonts: Fonts, y: number, brand: Brand): number {
  text(page, "Sign", COLS.sign, y, fonts.bold, 9, MUTED);
  text(page, "Size", COLS.size, y, fonts.bold, 9, MUTED);
  text(page, "Qty", COLS.qty, y, fonts.bold, 9, MUTED);
  text(page, "Material", COLS.material, y, fonts.bold, 9, MUTED);
  page.drawLine({ start: { x: M, y: y - 5 }, end: { x: A4.w - M, y: y - 5 }, thickness: 1.5, color: rgb(...brand.fill) });
  return y - ROW - 4;
}

/** A customer-facing quote on A4: each sign, then subtotal, tax, total and any deposit. Runs onto more pages if there are many signs. */
export async function buildQuotePdf(input: QuotePdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(`Quote ${input.job.number}`));
  const fonts: Fonts = { regular: await doc.embedFont(StandardFonts.Helvetica), bold: await doc.embedFont(StandardFonts.HelveticaBold) };
  let logo: PDFImage | null = null;
  if (input.logo) {
    const kind = sniffImage(input.logo);
    if (kind === "png") logo = await doc.embedPng(input.logo);
    else if (kind === "jpg") logo = await doc.embedJpg(input.logo);
  }

  const brand = pdfBrand(input.brand ?? null);
  let page = doc.addPage([A4.w, A4.h]);
  let y = tableHead(page, fonts, header(page, fonts, input, logo, brand), brand);
  const totalsHeight = ROW * (input.deposit ? 6 : 4);

  for (const line of input.lines) {
    const signLines = wrap(line.signType, fonts.regular, 10, WIDTHS.sign);
    const materialLines = wrap(line.material, fonts.regular, 10, WIDTHS.material);
    const rowH = Math.max(signLines.length, materialLines.length) * 12 + 3;
    if (y - rowH < M + totalsHeight) {
      page = doc.addPage([A4.w, A4.h]);
      y = tableHead(page, fonts, A4.h - M, brand);
    }
    signLines.forEach((s, i) => text(page, s, COLS.sign, y - i * 12, fonts.regular, 10));
    text(page, line.size, COLS.size, y, fonts.regular, 10);
    text(page, String(line.qty), COLS.qty, y, fonts.regular, 10);
    materialLines.forEach((s, i) => text(page, s, COLS.material, y - i * 12, fonts.regular, 10));
    y -= rowH;
    page.drawLine({ start: { x: M, y: y + 8 }, end: { x: A4.w - M, y: y + 8 }, thickness: 0.4, color: LINE });
  }

  const right = A4.w - M;
  const labelX = A4.w - M - mmToPt(70);
  y -= 6;
  text(page, `Subtotal (ex ${input.shop.taxName})`, labelX, y, fonts.regular, 10);
  rightText(page, input.totals.subtotal, right, y, fonts.regular, 10);
  y -= ROW;
  text(page, input.totals.taxLabel, labelX, y, fonts.regular, 10);
  rightText(page, input.totals.tax, right, y, fonts.regular, 10);
  y -= ROW + 4;
  page.drawLine({ start: { x: labelX, y: y + 14 }, end: { x: right, y: y + 14 }, thickness: 1.5, color: rgb(...brand.fill) });
  text(page, "Total", labelX, y, fonts.bold, 13);
  rightText(page, input.totals.total, right, y, fonts.bold, 13);
  if (input.deposit) {
    y -= ROW + 2;
    rightText(page, depositNote(input.deposit), right, y, fonts.regular, 10);
  }
  return doc.save();
}
