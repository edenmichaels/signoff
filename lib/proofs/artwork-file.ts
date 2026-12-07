export const MAX_ARTWORK_BYTES = 100 * 1024 * 1024;
export const CDR_MESSAGE = "Export from CorelDRAW as PDF or SVG and upload that.";
export const ACCEPTED_EXTENSIONS = [".pdf", ".ai", ".svg", ".png", ".jpg", ".jpeg"] as const;
/** For <input type="file" accept="…">. */
export const ACCEPT_ATTRIBUTE =
  ".pdf,.ai,.svg,.png,.jpg,.jpeg,application/pdf,image/svg+xml,image/png,image/jpeg";

export type ArtworkKind = "pdf" | "svg" | "png" | "jpg";

export type ArtworkCheck = { ok: true; kind: ArtworkKind } | { ok: false; message: string };

const KINDS: Record<string, ArtworkKind> = {
  pdf: "pdf",
  ai: "pdf", // Illustrator files saved with "Create PDF Compatible File" are PDFs inside
  svg: "svg",
  png: "png",
  jpg: "jpg",
  jpeg: "jpg",
};

export function checkArtworkFile(file: { name: string; size: number }): ArtworkCheck {
  const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  if (ext === "cdr") return { ok: false, message: CDR_MESSAGE };
  const kind = KINDS[ext];
  if (!kind) {
    return { ok: false, message: "That file type isn't supported. Upload a PDF, AI, SVG, PNG or JPG." };
  }
  if (file.size <= 0) return { ok: false, message: "That file is empty." };
  if (file.size > MAX_ARTWORK_BYTES) {
    return { ok: false, message: "That file is over 100 MB. Save a smaller copy and try again." };
  }
  return { ok: true, kind };
}

/** AI files only work if they were saved as PDF-compatible. They then start with "%PDF". */
export function looksLikePdf(firstBytes: Uint8Array): boolean {
  return (
    firstBytes.length >= 4 &&
    firstBytes[0] === 0x25 &&
    firstBytes[1] === 0x50 &&
    firstBytes[2] === 0x44 &&
    firstBytes[3] === 0x46
  );
}

export const AI_NOT_PDF_MESSAGE =
  'This Illustrator file wasn\'t saved as PDF-compatible. In Illustrator use Save As, tick "Create PDF Compatible File", or export a PDF.';
