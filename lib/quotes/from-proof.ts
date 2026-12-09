export type ProofSign = {
  name: string;
  widthMm: number;
  heightMm: number;
  qty: number;
  materials: { productId: string | null; name: string; coverage: "full_face" | "lettering" | "backing" | "frame"; coveragePct: number | null }[];
};

export type LineFromProof = {
  sign_type: string;
  width_mm: number;
  height_mm: number;
  qty: number;
  product_id: string | null;
  material_name: string;
  vinyl_m2: number;
  vinyl_product_id: string | null;
  labour_hours: number;
};

/**
 * One quote line per sign on the proof. The face/backing material becomes the line's material;
 * lettering becomes vinyl m² (face area × qty × coverage %). Frames and extra materials are listed in notes
 * so staff can add them as their own lines. Labour is left at 0 for staff to fill in.
 */
export function linesFromProof(signs: ProofSign[]): { lines: LineFromProof[]; notes: string[] } {
  const notes: string[] = [];
  const lines = signs.map((s) => {
    const bodies = s.materials.filter((m) => m.coverage === "full_face" || m.coverage === "backing");
    const body = bodies.find((m) => m.productId) ?? bodies[0];
    const lettering = s.materials.filter((m) => m.coverage === "lettering");
    const vinyl = lettering.find((m) => m.productId) ?? lettering[0];
    const faceM2 = (s.widthMm * s.heightMm) / 1_000_000;
    const vinylM2 = lettering.reduce((sum, m) => sum + faceM2 * s.qty * ((m.coveragePct ?? 100) / 100), 0);

    const left = [...bodies.filter((m) => m !== body), ...s.materials.filter((m) => m.coverage === "frame")];
    if (left.length) notes.push(`"${s.name}" also uses ${left.map((m) => m.name).join(", ")}. Add it as its own line if you charge for it.`);
    if (new Set(lettering.map((m) => m.productId)).size > 1) {
      notes.push(`"${s.name}" has more than one vinyl. All of it is priced as ${vinyl!.name}; change it if they cost different amounts.`);
    }
    return {
      sign_type: s.name,
      width_mm: s.widthMm,
      height_mm: s.heightMm,
      qty: s.qty,
      product_id: body?.productId ?? null,
      material_name: body?.name ?? "Material not chosen yet",
      vinyl_m2: Math.round(vinylM2 * 1000) / 1000,
      vinyl_product_id: vinyl?.productId ?? null,
      labour_hours: 0,
    };
  });
  return { lines, notes };
}
