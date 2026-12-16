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
import { pdfBrand } from "@/lib/brand/colours";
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
  /** The real size. Null on a car proof without one: the design then fits the sheet, marked "Not to scale". */
  artworkSizeMm: { widthMm: number; heightMm: number } | null;
  mockup: { photo: { kind: "png" | "jpg"; bytes: Uint8Array | ArrayBuffer }; placement: MockupPlacement } | null;
  logo: { kind: "png" | "jpg"; bytes: Uint8Array | ArrayBuffer } | null;
  titleBlock: TitleBlock;
  jobTitle: string;
  /** The shop's main colour (#rrggbb) for the logo block and top rule. Null or missing: black, like the shop's template. */
  brand?: string | null;
};

const INK = rgb(0.11, 0.1, 0.09);
const MUTED = rgb(0.34, 0.33, 0.31);
const LINE = rgb(0.75, 0.74, 0.72);

const A3 = { w: mmToPt(420), h: mmToPt(297) };
const MARGIN = mmToPt(10);
/** Height of the bottom strip (details table + small print). */
const STRIP_H = mmToPt(33);

type Drawable = {
  /** The file's own shape, used when there's no real size. */
  aspect: number;
  draw: (page: PDFPage, x: number, y: number, w: number, h: number, rotate?: number) => void;
};

async function embedArtwork(doc: PDFDocument, art: EmbeddableArtwork): Promise<Drawable> {
  if (art.kind === "pdf") {
    const [embedded]: PDFEmbeddedPage[] = await doc.embedPdf(art.bytes, [0]);
    return {
      aspect: embedded.width / embedded.height,
      draw: (page, x, y, width, height, rotate = 0) =>
        page.drawPage(embedded, { x, y, width, height, rotate: degrees(rotate) }),
    };
  }
  const image: PDFImage = await embedImage(doc, art.bytes, "artwork");
  return {
    aspect: image.width / image.height,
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

export function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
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

type Fonts = { regular: PDFFont; bold: PDFFont; italic: PDFFont };

const RED = rgb(0.86, 0.1, 0.1);
const GREY_CELL = rgb(0.9, 0.9, 0.9);

/** Draws text shrunk to fit a width, if needed. */
function fitText(page: PDFPage, text: string, font: PDFFont, size: number, x: number, y: number, maxW: number, color = INK) {
  const safe = pdfSafe(text);
  let s = size;
  while (s > 5 && font.widthOfTextAtSize(safe, s) > maxW) s -= 0.25;
  page.drawText(safe, { x, y, size: s, font, color });
}

/**
 * The bottom strip, laid out like the shop's usual proof sheet:
 * red colour warning, logo block, Client / Location / Prepared by / Date / Contact / Rev,
 * a "Please proof read" box, and the shop's small print along the bottom.
 */
function drawStrip(page: PDFPage, fonts: Fonts, tb: TitleBlock, logo: PDFImage | null, pageNo: number, pageCount: number, brand: ReturnType<typeof pdfBrand>) {
  const mm = mmToPt;
  const left = MARGIN;
  const right = A3.w - MARGIN;
  const bottom = MARGIN;
  const top = bottom + STRIP_H;
  const footerH = mm(5.5);
  const rowsBottom = bottom + footerH;
  const rowH = (top - rowsBottom) / 3;

  // Red colour warning, centred above the strip.
  tb.colourNote.forEach((line, i) => {
    const size = 8;
    const safe = pdfSafe(line);
    const w = fonts.italic.widthOfTextAtSize(safe, size);
    page.drawText(safe, { x: (A3.w - w) / 2, y: top + mm(6.5) - i * (size + 2.5), size, font: fonts.italic, color: RED });
  });

  // Thick rule across the top.
  page.drawLine({ start: { x: left, y: top }, end: { x: right, y: top }, thickness: 2, color: rgb(...brand.fill) });

  // Logo block in the shop's colour (black by default), rounded bottom-left corner.
  const logoW = mm(60);
  const r = mm(4);
  const h = top - bottom;
  page.drawSvgPath(`M0,0 H${logoW} V${h} H${r} Q0,${h} 0,${h - r} Z`, { x: left, y: top, color: rgb(...brand.fill) });
  if (logo) {
    const pad = mm(4);
    const ratio = Math.min((logoW - 2 * pad) / logo.width, (h - 2 * pad) / logo.height);
    const w = logo.width * ratio;
    const lh = logo.height * ratio;
    page.drawImage(logo, { x: left + (logoW - w) / 2, y: bottom + (h - lh) / 2, width: w, height: lh });
  } else {
    const lines = wrap(tb.shopName.toUpperCase(), fonts.bold, 16, logoW - mm(8));
    lines.slice(0, 3).forEach((line, i) => {
      const w = fonts.bold.widthOfTextAtSize(line, 16);
      page.drawText(line, { x: left + (logoW - w) / 2, y: bottom + h / 2 + (lines.length - 1) * 9 - i * 18 - 5, size: 16, font: fonts.bold, color: rgb(...brand.text) });
    });
  }

  // Table of details.
  const tableL = left + logoW;
  const boxW = mm(92);
  const tableR = right - boxW;
  const labelW = mm(24);
  const cellPad = mm(2.5);
  const textY = (rowTop: number) => rowTop - rowH / 2 - 3.5;
  const cell = (x: number, w: number, rowTop: number, label: string, grey: boolean, font = fonts.regular) => {
    if (grey) page.drawRectangle({ x, y: rowTop - rowH, width: w, height: rowH, color: GREY_CELL });
    fitText(page, label, font, 10, x + cellPad, textY(rowTop), w - 2 * cellPad);
  };
  const row1 = top;
  const row2 = top - rowH;
  const row3 = top - 2 * rowH;
  cell(tableL, labelW, row1, "Client", true);
  cell(tableL + labelW, tableR - tableL - labelW, row1, tb.strip.client, false);
  cell(tableL, labelW, row2, "Location", true);
  cell(tableL + labelW, tableR - tableL - labelW, row2, tb.strip.location, false);
  // Row 3: Prepared by | initials | Date | date | Contact | contact | Rev - Pg
  const cols = [
    { w: labelW, text: "Prepared by", grey: true },
    { w: mm(12), text: tb.strip.preparedBy, grey: false },
    { w: mm(14), text: "Date", grey: true },
    { w: mm(24), text: tb.strip.date, grey: false },
    { w: mm(16), text: "Contact", grey: true },
  ];
  let cx = tableL;
  for (const c of cols) {
    cell(cx, c.w, row3, c.text, c.grey);
    cx += c.w;
  }
  const verW = mm(30);
  cell(cx, tableR - cx - verW, row3, tb.strip.contact, false);
  cell(tableR - verW, verW, row3, `${tb.strip.version} - Pg ${pageNo} of ${pageCount}`, false, fonts.bold);
  // Grid lines.
  const grid = { thickness: 0.5, color: LINE };
  for (const y of [row2, row3, rowsBottom]) page.drawLine({ start: { x: tableL, y }, end: { x: tableR, y }, ...grid });
  page.drawLine({ start: { x: tableL + labelW, y: top }, end: { x: tableL + labelW, y: rowsBottom }, ...grid });
  let gx = tableL;
  for (const c of cols) {
    gx += c.w;
    page.drawLine({ start: { x: gx, y: row3 }, end: { x: gx, y: rowsBottom }, ...grid });
  }
  page.drawLine({ start: { x: tableR - verW, y: row3 }, end: { x: tableR - verW, y: rowsBottom }, ...grid });
  page.drawLine({ start: { x: tableR, y: top }, end: { x: tableR, y: rowsBottom }, ...grid });

  // Please proof read box.
  const bx = tableR + cellPad;
  const bw = boxW - 2 * cellPad;
  page.drawText("PLEASE PROOF READ", { x: bx, y: top - 10, size: 9, font: fonts.regular, color: INK });
  const size = 7;
  const lead = "VERY IMPORTANT: ";
  const leadW = fonts.regular.widthOfTextAtSize(lead, size);
  const lines = wrap(lead + tb.proofReadNote, fonts.regular, size, bw);
  lines.forEach((line, i) => {
    const y = top - 19 - i * (size + 1.6);
    if (i === 0 && line.startsWith(lead)) {
      page.drawText(lead, { x: bx, y, size, font: fonts.regular, color: RED });
      page.drawText(line.slice(lead.length), { x: bx + leadW + 1.5, y, size, font: fonts.regular, color: INK });
    } else {
      page.drawText(line, { x: bx, y, size, font: fonts.regular, color: INK });
    }
  });

  // Small print along the bottom.
  fitText(page, tb.disclaimer, fonts.regular, 8, tableL + cellPad, bottom + mm(1.6), right - tableL - 2 * cellPad, MUTED);
}

/** Job number, title, signs and materials: a compact block at the top left of the drawing space. */
function drawJobNotes(page: PDFPage, fonts: Fonts, tb: TitleBlock, jobTitle: string, extra: string | null) {
  let y = A3.h - MARGIN - 12;
  page.drawText(pdfSafe(`${tb.strip.jobNumber}  ${jobTitle}`), { x: MARGIN, y, size: 12, font: fonts.bold, color: INK });
  y -= 13;
  if (extra) {
    page.drawText(pdfSafe(extra), { x: MARGIN, y, size: 8, font: fonts.bold, color: MUTED });
    y -= 12;
  }
  for (const item of tb.items) {
    page.drawText(pdfSafe(`${item.name} ${item.qty}: ${item.size}${item.fixing ? `. Fixing: ${item.fixing}` : ""}`), {
      x: MARGIN,
      y,
      size: 8,
      font: fonts.bold,
      color: INK,
    });
    y -= 10;
    for (const m of item.materials) {
      page.drawText(pdfSafe(`   ${m}`), { x: MARGIN, y, size: 8, font: fonts.regular, color: INK });
      y -= 10;
    }
  }
  return y;
}

function drawingArea() {
  const dimSpace = mmToPt(16);
  const notesSpace = mmToPt(30);
  const bottom = MARGIN + STRIP_H + mmToPt(14) + dimSpace;
  return {
    x: MARGIN + dimSpace,
    y: bottom,
    w: A3.w - 2 * MARGIN - dimSpace - mmToPt(6),
    h: A3.h - MARGIN - notesSpace - bottom,
  };
}

/** The standard scale (1:N) the artwork is drawn at on the A3 proof sheet. */
export function proofSheetScale(size: { widthMm: number; heightMm: number }): number {
  const area = drawingArea();
  return chooseScale(size, { widthMm: ptToMm(area.w), heightMm: ptToMm(area.h) });
}

/** Builds the proof: A3 proof sheet, optional mock-up page, then the artwork at exact size (when the real size is known). */
export async function buildProofPdf(input: ProofPdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(`${input.titleBlock.strip.jobNumber} ${input.jobTitle} ${input.titleBlock.strip.version}`));
  doc.setCreator("SignOff");
  const brand = pdfBrand(input.brand ?? null);
  const fonts = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
  };
  const artwork = await embedArtwork(doc, input.artwork);
  const logo = input.logo
    ? await embedImage(doc, input.logo.bytes, "logo")
    : null;
  const size = input.artworkSizeMm;
  const aspect = size ? size.widthMm / size.heightMm : artwork.aspect;

  // ---- Page 1: proof sheet
  const sheet = doc.addPage([A3.w, A3.h]);
  const area = drawingArea();
  const sheetCount = input.mockup ? 2 : 1;
  if (size) {
    drawToScale(sheet, fonts, artwork, size);
  } else {
    // No real size: fit the design to the drawing space, keeping its shape.
    const fit = Math.min(area.w / aspect, area.h);
    const drawW = fit * aspect;
    const drawH = fit;
    const ox = area.x + (area.w - drawW) / 2;
    const oy = area.y + (area.h - drawH) / 2;
    artwork.draw(sheet, ox, oy, drawW, drawH);
    sheet.drawRectangle({ x: ox, y: oy, width: drawW, height: drawH, borderColor: LINE, borderWidth: 0.5 });
    sheet.drawText("NOT TO SCALE", { x: area.x, y: MARGIN + STRIP_H + mmToPt(16), size: 8, font: fonts.bold, color: INK });
  }

  const notes = [input.titleBlock.heading, size ? null : "NOT TO SCALE"].filter(Boolean).join("  ·  ");
  drawJobNotes(sheet, fonts, input.titleBlock, input.jobTitle, notes || null);
  drawStrip(sheet, fonts, input.titleBlock, logo, 1, sheetCount, brand);

  // ---- Page 2: mock-up on the site or vehicle photo (indicative only)
  if (input.mockup) {
    const photo = await embedImage(doc, input.mockup.photo.bytes, input.titleBlock.heading ? "vehicle photo" : "site photo");
    const page = doc.addPage([A3.w, A3.h]);
    const notesBottom = drawJobNotes(page, fonts, input.titleBlock, input.jobTitle, input.titleBlock.mockupLabel);
    const floor = MARGIN + STRIP_H + mmToPt(14);
    const maxW = A3.w - 2 * MARGIN;
    const maxH = Math.min(notesBottom - 6, A3.h - MARGIN - mmToPt(30)) - floor;
    const ratio = Math.min(maxW / photo.width, maxH / photo.height);
    const pw = photo.width * ratio;
    const ph = photo.height * ratio;
    const px = MARGIN + (maxW - pw) / 2;
    const py = floor + (maxH - ph) / 2;
    page.drawImage(photo, { x: px, y: py, width: pw, height: ph });
    const { x, y, width, rotation } = input.mockup.placement;
    const aw = width * pw;
    const ah = aw / aspect;
    // Placement is the artwork's top-left corner, measured from the photo's top-left,
    // rotated clockwise around that corner (as on screen). PDF y grows upwards and
    // rotates anticlockwise around the bottom-left corner, so convert.
    const phi = (-rotation * Math.PI) / 180;
    const topLeft = { x: px + x * pw, y: py + ph - y * ph };
    artwork.draw(page, topLeft.x + ah * Math.sin(phi), topLeft.y - ah * Math.cos(phi), aw, ah, -rotation);
    drawStrip(page, fonts, input.titleBlock, logo, 2, sheetCount, brand);
  }

  // ---- Last page: artwork at exact full size (only when the real size is known)
  if (size) {
    const wPt = mmToPt(size.widthMm);
    const hPt = mmToPt(size.heightMm);
    const largest = Math.max(wPt, hPt);
    const userUnit = largest > PDF_MAX_PT ? Math.ceil((largest / PDF_MAX_PT) * 1000) / 1000 : 1;
    const full = doc.addPage([wPt / userUnit, hPt / userUnit]);
    if (userUnit !== 1) full.node.set(PDFName.of("UserUnit"), PDFNumber.of(userUnit));
    artwork.draw(full, 0, 0, wPt / userUnit, hPt / userUnit);
  }

  return doc.save();
}

/** The proof sheet drawing at a standard scale, with dimension lines and a scale bar. */
function drawToScale(sheet: PDFPage, fonts: Fonts, artwork: Drawable, { widthMm, heightMm }: { widthMm: number; heightMm: number }) {
  const area = drawingArea();
  const scale = proofSheetScale({ widthMm, heightMm });
  const drawW = mmToPt(widthMm / scale);
  const drawH = mmToPt(heightMm / scale);
  const ox = area.x + (area.w - drawW) / 2;
  const oy = area.y + (area.h - drawH) / 2;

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
  const by = MARGIN + STRIP_H + mmToPt(16);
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
}
