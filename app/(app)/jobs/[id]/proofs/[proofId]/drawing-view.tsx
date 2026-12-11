"use client";

import { useEffect, useRef, useState } from "react";
import { Arrow, Image as KImage, Layer, Line, Rect, Stage, Text } from "react-konva";
import { proofSheetScale } from "@/lib/proofs/pdf";
import { scaleBarLengthMm } from "@/lib/proofs/scale";
import { formatLength, type Units } from "@/lib/calc/units";
import { matGrid } from "./mat-grid";
import { useImage } from "./use-image";

/** On-screen version of the proof drawing: artwork to scale, dimension lines and a scale bar. */
export default function DrawingView({
  imageUrl,
  widthMm,
  heightMm,
  units,
}: {
  imageUrl: string | null;
  widthMm: number;
  heightMm: number;
  units: Units;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [stageW, setStageW] = useState(800);
  const image = useImage(imageUrl);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStageW(el.clientWidth));
    ro.observe(el);
    setStageW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const pad = 56;
  const stageH = Math.max(260, Math.min(520, stageW * 0.5));
  // Same scale the PDF proof sheet will use, so the label matches what gets printed.
  const scale = proofSheetScale({ widthMm, heightMm });
  const fit = Math.min((stageW - pad * 2) / (widthMm / scale), (stageH - pad * 2) / (heightMm / scale));
  const w = (widthMm / scale) * fit;
  const h = (heightMm / scale) * fit;
  const x = (stageW - w) / 2;
  const y = (stageH - h) / 2 - 10;
  const bar = scaleBarLengthMm(scale, (stageW * 0.3) / fit);
  const barPx = (bar / scale) * fit;
  const ink = "#1c1917";
  // Cutting-mat grid: 10 mm squares on the printed proof, lined up with the artwork's corner.
  const gridPx = 10 * fit;

  return (
    <div
      ref={box}
      className="w-full overflow-hidden rounded-lg border border-line bg-white theme-light print:bg-none!"
      style={gridPx >= 4 ? matGrid(`${gridPx}px`, `${x % gridPx}px ${y % gridPx}px`) : undefined}
      aria-label="Drawing preview"
    >
      <Stage width={stageW} height={stageH}>
        <Layer listening={false}>
          {image ? (
            <KImage image={image} x={x} y={y} width={w} height={h} />
          ) : (
            <Rect x={x} y={y} width={w} height={h} fill="#f5f5f4" />
          )}
          <Rect x={x} y={y} width={w} height={h} stroke="#a8a29e" strokeWidth={1} />
          {/* width */}
          <Arrow points={[x, y + h + 22, x + w, y + h + 22]} pointerAtBeginning pointerLength={7} pointerWidth={6} stroke={ink} fill={ink} strokeWidth={1} />
          <Line points={[x, y + h + 4, x, y + h + 28]} stroke="#78716c" strokeWidth={0.75} />
          <Line points={[x + w, y + h + 4, x + w, y + h + 28]} stroke="#78716c" strokeWidth={0.75} />
          <Text text={formatLength(widthMm, units)} x={x} width={w} y={y + h + 28} align="center" fontSize={14} fontStyle="bold" fill={ink} />
          {/* height */}
          <Arrow points={[x - 22, y, x - 22, y + h]} pointerAtBeginning pointerLength={7} pointerWidth={6} stroke={ink} fill={ink} strokeWidth={1} />
          <Line points={[x - 4, y, x - 28, y]} stroke="#78716c" strokeWidth={0.75} />
          <Line points={[x - 4, y + h, x - 28, y + h]} stroke="#78716c" strokeWidth={0.75} />
          <Text text={formatLength(heightMm, units)} x={x - 44} y={y + h} rotation={-90} width={h} align="center" fontSize={14} fontStyle="bold" fill={ink} />
          {/* scale bar */}
          {[0, 1, 2, 3].map((i) => (
            <Rect key={i} x={12 + (barPx / 4) * i} y={stageH - 18} width={barPx / 4} height={6} fill={i % 2 ? "#fff" : ink} stroke={ink} strokeWidth={0.75} />
          ))}
          <Text text={`0`} x={10} y={stageH - 32} fontSize={11} fill={ink} />
          <Text text={bar >= 1000 ? `${bar / 1000} m` : `${bar} mm`} x={12 + barPx - 10} y={stageH - 32} fontSize={11} fill={ink} />
          <Text text={`Prints at 1:${scale} on the A3 proof`} x={24 + barPx + 16} y={stageH - 20} fontSize={12} fontStyle="bold" fill={ink} />
        </Layer>
      </Stage>
    </div>
  );
}
