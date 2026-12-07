"use client";

import { sniffImage } from "./pdf";

import type { ArtworkKind } from "./artwork-file";
import { ptToMm } from "./scale";

export type ArtworkInfo = {
  pxWidth: number | null;
  pxHeight: number | null;
  /** Real size suggested by the file itself (PDF page size, SVG mm/in units). */
  suggestedMm: { widthMm: number; heightMm: number } | null;
  /** A PNG for showing on screen and on the mock-up. Null when the file itself is an image. */
  preview: Blob | null;
  aspect: number;
};

async function loadPdfJs() {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  return pdfjs;
}

function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't make a preview."))), "image/png"),
  );
}

export async function renderPdfFirstPage(bytes: ArrayBuffer, targetWidthPx: number) {
  const pdfjs = await loadPdfJs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
  const page = await doc.getPage(1);
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(targetWidthPx / base.width, 8000 / Math.max(base.width, base.height));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  const png = await canvasToPng(canvas);
  await doc.loadingTask.destroy();
  return { png, widthPt: base.width, heightPt: base.height };
}

// Plain numbers and "px" are CSS pixels (96 per inch). It is only a starting size; the user sets the real one.
const SVG_UNITS: Record<string, number> = { "": 25.4 / 96, px: 25.4 / 96, mm: 1, cm: 10, in: 25.4, pt: 25.4 / 72, pc: 25.4 / 6 };

export function svgSize(svgText: string): { w: number; h: number; mm: { widthMm: number; heightMm: number } | null } {
  const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
  const svg = doc.documentElement;
  const read = (attr: string) => {
    const m = (svg.getAttribute(attr) ?? "").trim().match(/^([\d.]+)\s*([a-z%]*)$/i);
    return m ? { value: Number(m[1]), unit: m[2].toLowerCase() } : null;
  };
  const vb = (svg.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
  const width = read("width");
  const height = read("height");
  const w = width && !width.unit.includes("%") ? width.value : vb[2] || 1000;
  const h = height && !height.unit.includes("%") ? height.value : vb[3] || 1000;
  const unit = width?.unit ?? "";
  const factor = SVG_UNITS[unit];
  return { w, h, mm: factor ? { widthMm: w * factor, heightMm: h * factor } : null };
}

export async function svgToPng(svgText: string, targetWidthPx: number): Promise<Blob> {
  const { w, h } = svgSize(svgText);
  const scale = Math.min(targetWidthPx / w, 8000 / Math.max(w, h));
  const url = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await canvasToPng(canvas);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function inspectArtwork(file: File, kind: ArtworkKind): Promise<ArtworkInfo> {
  if (kind === "pdf") {
    const { png, widthPt, heightPt } = await renderPdfFirstPage(await file.arrayBuffer(), 2400);
    return {
      pxWidth: null,
      pxHeight: null,
      suggestedMm: { widthMm: ptToMm(widthPt), heightMm: ptToMm(heightPt) },
      preview: png,
      aspect: widthPt / heightPt,
    };
  }
  if (kind === "svg") {
    const text = await file.text();
    const { w, h, mm } = svgSize(text);
    return { pxWidth: null, pxHeight: null, suggestedMm: mm, preview: await svgToPng(text, 2400), aspect: w / h };
  }
  const bitmap = await createImageBitmap(file);
  const info = {
    pxWidth: bitmap.width,
    pxHeight: bitmap.height,
    suggestedMm: null,
    preview: null,
    aspect: bitmap.width / bitmap.height,
  };
  bitmap.close();
  return info;
}

export async function fetchBytes(url: string): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Couldn't download a file for the PDF.");
  return res.arrayBuffer();
}

export function downloadBlob(bytes: Uint8Array, filename: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Makes sure image bytes are a real PNG or JPEG. Anything else the browser can open
 * (WebP, HEIC on Safari, a PNG saved with a .jpg name…) is redrawn as PNG.
 */
export async function toPngOrJpg(bytes: ArrayBuffer): Promise<ArrayBuffer> {
  if (sniffImage(bytes)) return bytes;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(new Blob([bytes]));
  } catch {
    throw new Error("One of the images can't be opened. Save it as PNG or JPG and upload it again.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  return (await canvasToPng(canvas)).arrayBuffer();
}
