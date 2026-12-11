"use client";

import { useEffect, useRef, useState } from "react";
import { Image as KImage, Layer, Stage, Transformer } from "react-konva";
import type Konva from "konva";
import type { MockupPlacement } from "@/lib/proofs/pdf";
import { matGrid } from "./mat-grid";
import { useImage } from "./use-image";

/** Drag, resize and rotate the artwork on the site photo. Placement is stored as fractions of the photo. */
export default function MockupEditor({
  photoUrl,
  artworkUrl,
  aspect,
  placement,
  readOnly,
  onChange,
}: {
  photoUrl: string;
  artworkUrl: string | null;
  aspect: number;
  placement: MockupPlacement;
  readOnly: boolean;
  onChange: (p: MockupPlacement) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const node = useRef<Konva.Image>(null);
  const tr = useRef<Konva.Transformer>(null);
  const [stageW, setStageW] = useState(800);
  const photo = useImage(photoUrl);
  const art = useImage(artworkUrl);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStageW(el.clientWidth));
    ro.observe(el);
    setStageW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (tr.current && node.current && !readOnly) {
      tr.current.nodes([node.current]);
      tr.current.getLayer()?.batchDraw();
    }
  }, [art, photo, readOnly]);

  const stageH = photo ? (stageW * photo.height) / photo.width : stageW * 0.6;
  const w = placement.width * stageW;
  const h = w / aspect;

  function emit() {
    const n = node.current;
    if (!n) return;
    const width = (n.width() * n.scaleX()) / stageW;
    n.scaleX(1);
    n.scaleY(1);
    n.width(width * stageW);
    n.height((width * stageW) / aspect);
    onChange({ x: n.x() / stageW, y: n.y() / stageH, width, rotation: n.rotation() });
  }

  return (
    <div ref={box} className="w-full overflow-hidden rounded-lg border border-line bg-stone-200 theme-light print:bg-none!" style={matGrid("10mm")}>
      <Stage width={stageW} height={stageH}>
        <Layer>
          {photo ? <KImage image={photo} width={stageW} height={stageH} listening={false} /> : null}
          {art ? (
            <KImage
              ref={node}
              image={art}
              x={placement.x * stageW}
              y={placement.y * stageH}
              width={w}
              height={h}
              rotation={placement.rotation}
              draggable={!readOnly}
              onDragEnd={emit}
              onTransformEnd={emit}
            />
          ) : null}
          {!readOnly ? (
            <Transformer
              ref={tr}
              keepRatio
              enabledAnchors={["top-left", "top-right", "bottom-left", "bottom-right"]}
              anchorSize={16}
              rotateAnchorOffset={30}
              borderStroke="#c2410c"
              anchorStroke="#c2410c"
            />
          ) : null}
        </Layer>
      </Stage>
    </div>
  );
}
