/** Dots per inch the artwork will have when printed at full size (the worse direction). */
export function effectiveDpi(
  pixels: { widthPx: number; heightPx: number },
  size: { widthMm: number; heightMm: number },
): number {
  const across = pixels.widthPx / (size.widthMm / 25.4);
  const down = pixels.heightPx / (size.heightMm / 25.4);
  return Math.min(across, down);
}

/** null for vector artwork (PDF/AI/SVG), which prints sharp at any size. */
export function dpiWarning(dpi: number | null): string | null {
  if (dpi === null || dpi >= 72) return null;
  return `This artwork is only ${Math.floor(dpi)} dpi at full size. Below 72 dpi it will look blurry or blocky. Ask for a bigger or vector file.`;
}
