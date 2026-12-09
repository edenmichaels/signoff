export type WarningProduct = {
  name: string;
  group: "films" | "rigid" | "lengths" | "illumination" | "hardware";
  categoryName: string;
  indoorOutdoor: "indoor" | "outdoor" | "both" | null;
  needsLaminateOutdoors: boolean;
  filmType: "cast" | "calendered" | null;
};

/** Plain-language warnings about the chosen materials for this job. */
export function materialWarnings(job: { outdoor: boolean; curved: boolean }, products: WarningProduct[]): string[] {
  const out: string[] = [];
  const hasLaminate = products.some((p) => /laminat/i.test(p.categoryName));
  for (const p of products) {
    if (job.outdoor && p.indoorOutdoor === "indoor") out.push(`${p.name} is for indoor use, but this job is outdoors.`);
    if (job.outdoor && p.needsLaminateOutdoors && !hasLaminate) {
      out.push(`${p.name} needs a laminate outdoors, and there's no laminate on this job.`);
    }
    if (job.curved && p.filmType === "calendered") {
      out.push(`${p.name} is calendered vinyl, which can lift on curves and vehicles. Use cast vinyl.`);
    }
  }
  return [...new Set(out)];
}
