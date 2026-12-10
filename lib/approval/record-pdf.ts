import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { signoffStatement } from "@/lib/jobs/photos";
import { pdfSafe, wrap } from "@/lib/proofs/pdf";
import { mmToPt } from "@/lib/proofs/scale";

export type ApprovalAnswer = {
  action: "approved" | "changes_requested";
  /** The full name the customer typed. */
  customerName: string | null;
  /** ISO date-time. */
  at: string;
  ip: string | null;
  userAgent: string | null;
  comment: string | null;
};

/** The customer's sign-off of the finished install, recorded on the installer's phone (N1). */
export type InstallSignoffRecord = {
  /** The name the customer typed. */
  name: string;
  /** ISO date-time. */
  at: string;
  /** The approved revision it was installed to, or null. */
  revision: string | null;
  /** The finger signature as PNG bytes, or null when it couldn't be loaded. */
  signature: Uint8Array | ArrayBuffer | null;
};

export type ApprovalRecordInput = {
  shop: { name: string };
  job: { number: string; title: string };
  customer: string;
  /** The shop's proof disclaimer, as on the proof. */
  disclaimer: string;
  /** Oldest revision first. */
  revisions: {
    revision: string;
    /** ISO date-time the first approval link was made, or null if never sent. */
    sentAt: string | null;
    views: number;
    /** Oldest first. */
    answers: ApprovalAnswer[];
  }[];
  /** ISO date-time the record was made. */
  madeAt: string;
  /** Left out (or null) when the customer hasn't signed off the install. */
  signoff?: InstallSignoffRecord | null;
};

const INK = rgb(0.11, 0.1, 0.09);
const MUTED = rgb(0.34, 0.33, 0.31);
const LINE = rgb(0.75, 0.74, 0.72);
const A4 = { w: mmToPt(210), h: mmToPt(297) };
const M = mmToPt(15);
const WIDTH = A4.w - 2 * M;
const FOOTER = 24;

/** Date and time in shop time (Brisbane), e.g. "10 Dec 2026, 2:05 pm". */
export function formatRecordTime(iso: string): string {
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Australia/Brisbane",
  }).format(new Date(iso));
}

/** The headline for one customer answer, e.g. "Approved by Jane Citizen". */
export function answerHeadline(a: Pick<ApprovalAnswer, "action" | "customerName">): string {
  const name = a.customerName?.trim();
  if (a.action === "approved") return name ? `Approved by ${name}` : "Approved";
  return name ? `Changes asked for by ${name}` : "Changes asked for";
}

type Fonts = { regular: PDFFont; bold: PDFFont };

/** Wraps at spaces, then breaks any word still too wide (a long browser string or link) into pieces that fit. */
export function wrapHard(s: string, font: PDFFont, size: number, maxWidth: number): string[] {
  return wrap(s, font, size, maxWidth).flatMap((line) => {
    if (font.widthOfTextAtSize(line, size) <= maxWidth) return [line];
    const pieces: string[] = [];
    let piece = "";
    for (const ch of line) {
      if (piece && font.widthOfTextAtSize(piece + ch, size) > maxWidth) {
        pieces.push(piece);
        piece = ch;
      } else piece += ch;
    }
    if (piece) pieces.push(piece);
    return pieces;
  });
}

/**
 * A plain A4 record of what the customer did with each proof revision: when it was sent,
 * how often it was opened, who approved or asked for changes, when, from which IP and browser,
 * and what they wrote. Runs onto more pages rather than cutting anything off.
 */
export async function buildApprovalRecordPdf(input: ApprovalRecordInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(`Approval record ${input.job.number}`));
  doc.setCreator("SignOff");
  const fonts: Fonts = { regular: await doc.embedFont(StandardFonts.Helvetica), bold: await doc.embedFont(StandardFonts.HelveticaBold) };

  let page: PDFPage = doc.addPage([A4.w, A4.h]);
  let y = A4.h - M;

  /** Starts a new page when the next block won't fit above the footer. */
  const room = (height: number) => {
    if (y - height < M + FOOTER) {
      page = doc.addPage([A4.w, A4.h]);
      y = A4.h - M;
    }
  };
  /** Writes wrapped text, one line at a time so long text can run over a page break. */
  const para = (s: string, font: PDFFont, size: number, opts: { color?: typeof INK; indent?: number; gap?: number } = {}) => {
    const indent = opts.indent ?? 0;
    const lead = size + 3;
    for (const line of wrapHard(s, font, size, WIDTH - indent)) {
      room(lead);
      y -= lead;
      page.drawText(line, { x: M + indent, y, size, font, color: opts.color ?? INK });
    }
    y -= opts.gap ?? 0;
  };
  const rule = (thickness = 0.5) => {
    room(10);
    y -= 6;
    page.drawLine({ start: { x: M, y }, end: { x: A4.w - M, y }, thickness, color: LINE });
    y -= 4;
  };

  // Heading.
  para("APPROVAL RECORD", fonts.bold, 20, { gap: 2 });
  para(input.shop.name, fonts.bold, 11, { color: MUTED, gap: 8 });
  para(`Job ${input.job.number}: ${input.job.title}`, fonts.bold, 12);
  para(`Customer: ${input.customer}`, fonts.regular, 11);
  para(`Record made ${formatRecordTime(input.madeAt)} (Brisbane time)`, fonts.regular, 9, { color: MUTED });
  rule(1);

  for (const rev of input.revisions) {
    room(60); // keep a revision's heading with its first lines
    y -= 6;
    para(`Rev ${rev.revision}`, fonts.bold, 13, { gap: 2 });
    para(rev.sentAt ? `Sent to the customer ${formatRecordTime(rev.sentAt)}` : "Not sent to the customer", fonts.regular, 10);
    para(`Opened by the customer ${rev.views === 1 ? "once" : `${rev.views} times`}`, fonts.regular, 10, { gap: 2 });
    if (rev.answers.length === 0) para("No answer yet.", fonts.regular, 10, { color: MUTED });
    for (const a of rev.answers) {
      room(50);
      y -= 4;
      para(answerHeadline(a), fonts.bold, 11, { indent: 10 });
      para(formatRecordTime(a.at), fonts.regular, 10, { indent: 10 });
      para(`IP address: ${a.ip ?? "not recorded"}`, fonts.regular, 9, { indent: 10, color: MUTED });
      para(`Browser: ${a.userAgent?.trim() || "not recorded"}`, fonts.regular, 9, { indent: 10, color: MUTED });
      if (a.comment?.trim()) {
        para("Comments:", fonts.bold, 10, { indent: 10 });
        for (const c of a.comment.split(/\r?\n/).filter((l) => l.trim())) para(c, fonts.regular, 10, { indent: 20 });
      }
    }
    rule();
  }

  if (input.signoff) {
    const s = input.signoff;
    const sig = s.signature ? await doc.embedPng(s.signature).catch(() => null) : null;
    const scale = sig ? Math.min(1, 200 / sig.width, 70 / sig.height) : 0;
    room(70 + (sig ? sig.height * scale : 0)); // keep the heading with the signature
    y -= 6;
    para("Customer sign-off on site", fonts.bold, 13, { gap: 2 });
    para(signoffStatement(s.revision), fonts.regular, 10);
    para(`Signed by ${s.name.trim()}`, fonts.bold, 11);
    para(formatRecordTime(s.at), fonts.regular, 10, { gap: 4 });
    if (sig) {
      const w = sig.width * scale;
      const h = sig.height * scale;
      y -= h;
      page.drawImage(sig, { x: M, y, width: w, height: h });
      page.drawLine({ start: { x: M, y: y - 2 }, end: { x: M + 200, y: y - 2 }, thickness: 0.5, color: LINE });
      y -= 4;
    } else para("Signature: couldn't be loaded", fonts.regular, 9, { color: MUTED });
    rule();
  }

  y -= 4;
  para("Proof disclaimer", fonts.bold, 10);
  para(input.disclaimer, fonts.regular, 9, { color: MUTED });
  y -= 6;
  para(
    "This record is taken from SignOff's approval history, which can't be changed or deleted once written. Times are Brisbane time.",
    fonts.regular,
    8,
    { color: MUTED },
  );

  const pages = doc.getPages();
  pages.forEach((p, i) => {
    const footer = pdfSafe(`${input.job.number} approval record - page ${i + 1} of ${pages.length}`);
    p.drawText(footer, { x: M, y: M, size: 8, font: fonts.regular, color: MUTED });
  });
  return doc.save();
}
