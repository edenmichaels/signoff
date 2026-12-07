import {
  PDFDocument,
  PDFName,
  PDFNumber,
  StandardFonts,
  degrees,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFEmbeddedPage,
  type PDFPage,
} from "pdf-lib";
import { PDF_MAX_PT, chooseScale, mmToPt, ptToMm, scaleBarLengthMm } from "./scale";
import type { TitleBlock } from "./title-block";

/** Artwork the PDF can embed. SVGs are turned into PNG in the browser first. */
/** Works out from the file's first bytes whether it is really a PNG or a JPEG (file names can lie). */
export function sniffImage(bytes: Uint8Array | ArrayBuffer): "png" | "jpg" | null {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  return null;
}

async function embedImage(doc: PDFDocument, bytes: Uint8Array | ArrayBuffer, what: string): Promise<PDFImage> {
  const kind = sniffImage(bytes);
  if (kind === "png") return doc.embedPng(bytes);
  if (kind === "jpg") return doc.embedJpg(bytes);
  throw new Error(`The ${what} isn't a PNG or JPG the PDF can use. Save it as PNG or JPG and upload it again.`);
}

export type EmbeddableArtwork = { kind: "pdf" | "png" | "jpg"; bytes: Uint8Array | ArrayBuffer };

/** Where the artwork sits on the site photo, as fractions of the photo (0–1). */
export type MockupPlacement = { x: number; y: number; width: number; rotation: number };

export type ProofPdfInput = {
  artwork: EmbeddableArtwork;
  artworkSizeMm: { widthMm: number; heightMm: number };
  mockup: { photo: { kind: "png" | "jpg"; bytes: Uint8Array | ArrayBuffer }; placement: MockupPlacement } | null;
  logo: { kind: "png" | "jpg"; bytes: Uint8Array | ArrayBuffer } | null;
  titleBlock: TitleBlock;
  jobTitle: string;
};

const INK = rgb(0.11, 0.1, 0.09);
const MUTED = rgb(0.34, 0.33, 0.31);
const LINE = rgb(0.75, 0.74, 0.72);
const ACCENT = rgb(0.76, 0.25, 0.05);

const A3 = { w: mmToPt(420), h: mmToPt(297) };
const MARGIN = mmToPt(10);
const SIDEBAR = mmToPt(110);

type Drawable = { draw: (page: PDFPage, x: number, y: number, w: number, h: number, rotate?: number) => void };

async function embedArtwork(doc: PDFDocument, art: EmbeddableArtwork): Promise<Drawable> {
  if (art.kind === "pdf") {
    const [embedded]: PDFEmbeddedPage[] = await doc.embedPdf(art.bytes, [0]);
    return {
      draw: (page, x, y, width, height, rotate = 0) =>
        page.drawPage(embedded, { x, y, width, height, rotate: degrees(rotate) }),
    };
  }
  const image: PDFImage = await embedImage(doc, art.bytes, "artwork");
  return {
    draw: (page, x, y, width, height, rotate = 0) =>
      page.drawImage(image, { x, y, width, height, rotate: degrees(rotate) }),
  };
}

/** Standard PDF fonts only know Western characters; swap anything else for "?". */
const WIN_ANSI_EXTRAS = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");
export function pdfSafe(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (ch === "\n") return " ";
      if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || WIN_ANSI_EXTRAS.has(ch)) return ch;
      return "?";
    })
    .join("");
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = pdfSafe(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const attempt = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(attempt, size) <= maxWidth || !line) line = attempt;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawDimension(
  page: PDFPage,
  font: PDFFont,
  from: { x: number; y: number },
  to: { x: number; y: number },
  label: string,
  vertical: boolean,
) {
  const tick = 4;
  page.drawLine({ start: from, end: to, thickness: 0.6, color: INK });
  for (const p of [from, to]) {
    page.drawLine({
      start: vertical ? { x: p.x - tick, y: p.y } : { x: p.x, y: p.y - tick },
      end: vertical ? { x: p.x + tick, y: p.y } : { x: p.x, y: p.y + tick },
      thickness: 0.6,
      color: INK,
    });
  }
  const size = 9;
  const width = font.widthOfTextAtSize(label, size);
  if (vertical) {
    const midY = (from.y + to.y) / 2;
    page.drawRectangle({ x: from.x - size, y: midY - width / 2 - 2, width: size * 2 - 2, height: width + 4, color: rgb(1, 1, 1) });
    page.drawText(label, { x: from.x + 3, y: midY - width / 2, size, font, color: INK, rotate: degrees(90) });
  } else {
    const midX = (from.x + to.x) / 2;
    page.drawRectangle({ x: midX - width / 2 - 2, y: from.y - size / 2 - 1, width: width + 4, height: size + 2, color: rgb(1, 1, 1) });
    page.drawText(label, { x: midX - width / 2, y: from.y - 3, size, font, color: INK });
  }
}

function drawSidebar(
  page: PDFPage,
  fonts: { regular: PDFFont; bold: PDFFont },
  tb: TitleBlock,
  logo: PDFImage | null,
  scaleText: string,
) {
  const x = A3.w - MARGIN - SIDEBAR;
  const inner = SIDEBAR - 16;
  let y = A3.h - MARGIN;
  page.drawRectangle({ x, y: MARGIN, width: SIDEBAR, height: A3.h - 2 * MARGIN, borderColor: INK, borderWidth: 1 });

  const pad = 8;
  y -= pad;
  if (logo) {
    const maxH = mmToPt(22);
    const ratio = Math.min(inner / logo.width, maxH / logo.height);
    const h = logo.height * ratio;
    page.drawImage(logo, { x: x + pad, y: y - h, width: logo.width * ratio, height: h });
    y -= h + 6;
  }
  page.drawText(pdfSafe(tb.shopName), { x: x + pad, y: y - 14, size: 14, font: fonts.bold, color: INK });
  y -= 18;
  if (tb.shopAddress) {
    for (const line of wrap(tb.shopAddress, fonts.regular, 8, inner)) {
      page.drawText(line, { x: x + pad, y: y - 9, size: 8, font: fonts.regular, color: MUTED });
      y -= 10;
    }
  }
  y -= 6;
  page.drawLine({ start: { x, y }, end: { x: x + SIDEBAR, y }, thickness: 1, color: INK });
  y -= 4;

  for (const f of tb.fields) {
    page.drawText(pdfSafe(f.label.toUpperCase()), { x: x + pad, y: y - 9, size: 6.5, font: fonts.bold, color: MUTED });
    const lines = wrap(f.value, f.label === "Revision" ? fonts.bold : fonts.regular, 10, inner - 52);
    lines.forEach((line, i) => {
      page.drawText(line, {
        x: x + pad + 52,
        y: y - 10 - i * 12,
        size: 10,
        font: f.label === "Revision" || f.label === "Job" ? fonts.bold : fonts.regular,
        color: f.label === "Revision" ? ACCENT : INK,
      });
    });
    y -= Math.max(1, lines.length) * 12 + 4;
  }
  page.drawText(pdfSafe(scaleText), { x: x + pad, y: y - 9, size: 6.5, font: fonts.bold, color: MUTED });
  y -= 16;
  page.drawLine({ start: { x, y }, end: { x: x + SIDEBAR, y }, thickness: 1, color: INK });
  y -= 6;

  page.drawText("SIGNS", { x: x + pad, y: y - 9, size: 6.5, font: fonts.bold, color: MUTED });
  y -= 14;
  for (const item of tb.items) {
    page.drawText(pdfSafe(`${item.name}  ${item.qty}`), { x: x + pad, y: y - 10, size: 10, font: fonts.bold, color: INK });
    y -= 13;
    page.drawText(pdfSafe(item.size), { x: x + pad, y: y - 9, size: 9, font: fonts.regular, color: INK });
    y -= 12;
    for (const m of item.materials) {
      for (const line of wrap(`• ${m}`, fonts.regular, 8, inner)) {
        page.drawText(line, { x: x + pad, y: y - 9, size: 8, font: fonts.regular, color: INK });
        y -= 10;
      }
    }
    if (item.fixing) {
      for (const line of wrap(`Fixing: ${item.fixing}`, fonts.regular, 8, inner)) {
        page.drawText(line, { x: x + pad, y: y - 9, size: 8, font: fonts.regular, color: MUTED });
        y -= 10;
      }
    }
    y -= 6;
  }

  // Disclaimer pinned to the bottom of the sidebar.
  const lines = wrap(tb.disclaimer, fonts.regular, 7.5, inner);
  let by = MARGIN + pad + lines.length * 9;
  page.drawLine({ start: { x, y: by + 6 }, end: { x: x + SIDEBAR, y: by + 6 }, thickness: 1, color: INK });
  for (const line of lines) {
    page.drawText(line, { x: x + pad, y: by - 8, size: 7.5, font: fonts.regular, color: MUTED });
    by -= 9;
  }
}

function drawingArea() {
  const dimSpace = mmToPt(18);
  return {
    x: MARGIN + dimSpace,
    y: MARGIN + dimSpace + mmToPt(12),
    w: A3.w - 2 * MARGIN - SIDEBAR - dimSpace - mmToPt(8),
    h: A3.h - 2 * MARGIN - dimSpace - mmToPt(24),
  };
}

/** The standard scale (1:N) the artwork is drawn at on the A3 proof sheet. */
export function proofSheetScale(size: { widthMm: number; heightMm: number }): number {
  const area = drawingArea();
  return chooseScale(size, { widthMm: ptToMm(area.w), heightMm: ptToMm(area.h) });
}

/** Builds the proof: A3 proof sheet, optional mock-up page, then the artwork at exact size. */
export async function buildProofPdf(input: ProofPdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(`${input.titleBlock.fields.find((f) => f.label === "Job")?.value ?? ""} ${input.jobTitle}`));
  doc.setCreator("SignOff");
  const fonts = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
  };
  const artwork = await embedArtwork(doc, input.artwork);
  const logo = input.logo
    ? await embedImage(doc, input.logo.bytes, "logo")
    : null;
  const { widthMm, heightMm } = input.artworkSizeMm;

  // ---- Page 1: proof sheet
  const sheet = doc.addPage([A3.w, A3.h]);
  const area = drawingArea();
  const scale = proofSheetScale({ widthMm, heightMm });
  const drawW = mmToPt(widthMm / scale);
  const drawH = mmToPt(heightMm / scale);
  const ox = area.x + (area.w - drawW) / 2;
  const oy = area.y + (area.h - drawH) / 2;

  sheet.drawText(pdfSafe(input.jobTitle), { x: MARGIN, y: A3.h - MARGIN - 14, size: 16, font: fonts.bold, color: INK });
  artwork.draw(sheet, ox, oy, drawW, drawH);
  sheet.drawRectangle({ x: ox, y: oy, width: drawW, height: drawH, borderColor: LINE, borderWidth: 0.5 });

  // Dimension lines: width under the drawing, height to the left.
  const gap = mmToPt(7);
  sheet.drawLine({ start: { x: ox, y: oy - 2 }, end: { x: ox, y: oy - gap - 4 }, thickness: 0.3, color: MUTED });
  sheet.drawLine({ start: { x: ox + drawW, y: oy - 2 }, end: { x: ox + drawW, y: oy - gap - 4 }, thickness: 0.3, color: MUTED });
  drawDimension(sheet, fonts.regular, { x: ox, y: oy - gap }, { x: ox + drawW, y: oy - gap }, `${Math.round(widthMm)} mm`, false);
  sheet.drawLine({ start: { x: ox - 2, y: oy }, end: { x: ox - gap - 4, y: oy }, thickness: 0.3, color: MUTED });
  sheet.drawLine({ start: { x: ox - 2, y: oy + drawH }, end: { x: ox - gap - 4, y: oy + drawH }, thickness: 0.3, color: MUTED });
  drawDimension(sheet, fonts.regular, { x: ox - gap, y: oy }, { x: ox - gap, y: oy + drawH }, `${Math.round(heightMm)} mm`, true);

  // Scale bar, bottom left.
  const barReal = scaleBarLengthMm(scale, 60);
  const barLen = mmToPt(barReal / scale);
  const bx = area.x;
  const by = MARGIN + mmToPt(6);
  const segments = 4;
  for (let i = 0; i < segments; i++) {
    sheet.drawRectangle({
      x: bx + (barLen / segments) * i,
      y: by,
      width: barLen / segments,
      height: 4,
      color: i % 2 === 0 ? INK : rgb(1, 1, 1),
      borderColor: INK,
      borderWidth: 0.5,
    });
  }
  sheet.drawText("0", { x: bx - 2, y: by + 7, size: 7, font: fonts.regular, color: INK });
  const barLabel = barReal >= 1000 ? `${barReal / 1000} m` : `${barReal} mm`;
  sheet.drawText(barLabel, { x: bx + barLen - 4, y: by + 7, size: 7, font: fonts.regular, color: INK });
  const scaleText = `Scale 1:${scale} at A3`;
  sheet.drawText(scaleText, { x: bx + barLen + 24, y: by, size: 8, font: fonts.bold, color: INK });

  drawSidebar(sheet, fonts, input.titleBlock, logo, scaleText.toUpperCase());

  // ---- Page 2: mock-up on the site photo (indicative only)
  if (input.mockup) {
    const photo = await embedImage(doc, input.mockup.photo.bytes, "site photo");
    const page = doc.addPage([A3.w, A3.h]);
    page.drawText("Mock-up on site photo (for illustration, not to scale)", {
      x: MARGIN,
      y: A3.h - MARGIN - 14,
      size: 14,
      font: fonts.bold,
      color: INK,
    });
    const maxW = A3.w - 2 * MARGIN - SIDEBAR - mmToPt(8);
    const maxH = A3.h - 2 * MARGIN - mmToPt(14);
    const ratio = Math.min(maxW / photo.width, maxH / photo.height);
    const pw = photo.width * ratio;
    const ph = photo.height * ratio;
    const px = MARGIN + (maxW - pw) / 2;
    const py = MARGIN + (maxH - ph) / 2;
    page.drawImage(photo, { x: px, y: py, width: pw, height: ph });
    const { x, y, width, rotation } = input.mockup.placement;
    const aw = width * pw;
    const ah = aw * (heightMm / widthMm);
    // Placement is the artwork's top-left corner, measured from the photo's top-left,
    // rotated clockwise around that corner (as on screen). PDF y grows upwards and
    // rotates anticlockwise around the bottom-left corner, so convert.
    const phi = (-rotation * Math.PI) / 180;
    const topLeft = { x: px + x * pw, y: py + ph - y * ph };
    artwork.draw(page, topLeft.x + ah * Math.sin(phi), topLeft.y - ah * Math.cos(phi), aw, ah, -rotation);
    drawSidebar(page, fonts, input.titleBlock, logo, "MOCK-UP");
  }

  // ---- Last page: artwork at exact full size
  const wPt = mmToPt(widthMm);
  const hPt = mmToPt(heightMm);
  const largest = Math.max(wPt, hPt);
  const userUnit = largest > PDF_MAX_PT ? Math.ceil((largest / PDF_MAX_PT) * 1000) / 1000 : 1;
  const full = doc.addPage([wPt / userUnit, hPt / userUnit]);
  if (userUnit !== 1) full.node.set(PDFName.of("UserUnit"), PDFNumber.of(userUnit));
  artwork.draw(full, 0, 0, wPt / userUnit, hPt / userUnit);

  return doc.save();
}
