import type { CSSProperties } from "react";

/**
 * Faint cutting-mat grid (about 7% ink) drawn as a CSS background behind a canvas.
 * It is on screen only: it is not part of the Konva canvas, so it never reaches the PDF or an exported image.
 */
export function matGrid(step: string, offset = "0px 0px"): CSSProperties {
  const line = "rgb(28 25 23 / 0.07)";
  return {
    backgroundImage: `linear-gradient(to right, ${line} 1px, transparent 1px), linear-gradient(to bottom, ${line} 1px, transparent 1px)`,
    backgroundSize: `${step} ${step}`,
    backgroundPosition: offset,
  };
}
