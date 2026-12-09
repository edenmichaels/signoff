import { describe, expect, it } from "vitest";
import { materialWarnings } from "@/lib/calc/warnings";

const indoorVinyl = { name: "Indoor vinyl", group: "films" as const, categoryName: "Vinyl", indoorOutdoor: "indoor" as const, needsLaminateOutdoors: false, filmType: null };
const printMedia = { name: "Print vinyl", group: "films" as const, categoryName: "Print media", indoorOutdoor: "both" as const, needsLaminateOutdoors: true, filmType: null };
const laminate = { name: "Gloss laminate", group: "films" as const, categoryName: "Laminates", indoorOutdoor: "both" as const, needsLaminateOutdoors: false, filmType: null };
const calendered = { name: "Oracal 651", group: "films" as const, categoryName: "Vinyl", indoorOutdoor: "both" as const, needsLaminateOutdoors: false, filmType: "calendered" as const };

describe("material warnings", () => {
  it("outdoor job with an indoor-only product", () => {
    expect(materialWarnings({ outdoor: true, curved: false }, [indoorVinyl])).toEqual([
      "Indoor vinyl is for indoor use, but this job is outdoors.",
    ]);
    expect(materialWarnings({ outdoor: false, curved: false }, [indoorVinyl])).toEqual([]);
  });
  it("printed media outdoors with no laminate", () => {
    expect(materialWarnings({ outdoor: true, curved: false }, [printMedia])).toEqual([
      "Print vinyl needs a laminate outdoors, and there's no laminate on this job.",
    ]);
    expect(materialWarnings({ outdoor: true, curved: false }, [printMedia, laminate])).toEqual([]);
  });
  it("calendered vinyl on a curved surface or vehicle", () => {
    expect(materialWarnings({ outdoor: false, curved: true }, [calendered])).toEqual([
      "Oracal 651 is calendered vinyl, which can lift on curves and vehicles. Use cast vinyl.",
    ]);
  });
});
