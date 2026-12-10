import { describe, expect, it } from "vitest";
import {
  appendToNotes,
  canMeasureUp,
  formatSurvey,
  nameFromEmail,
  spotToMm,
  surveyErrors,
  surveySchema,
  type SpotInput,
  type SurveySpot,
} from "@/lib/jobs/survey";

const now = new Date("2026-12-11T02:00:00Z"); // 11 Dec, 12pm in Brisbane
const jobId = "6f1c2a8e-3b4d-4e5f-8a9b-0c1d2e3f4a5b";

const frontDoor: SurveySpot = {
  name: "Above front door",
  widthMm: 2400,
  heightMm: 600,
  surface: "Brick",
  groundMm: 3200,
  access: "EWP",
  note: "",
};

const blankInput: SpotInput = { name: "", width: "", height: "", surface: "", ground: "", access: "", note: "" };

describe("formatSurvey", () => {
  it("writes a dated, numbered block in mm", () => {
    const text = formatSurvey(
      [frontDoor, { ...frontDoor, name: "Side wall", widthMm: 6000, heightMm: 1200, surface: "Colorbond", groundMm: 2000, access: "Ladder", note: "Downpipe in the middle" }],
      { units: "mm", by: "Sam", now },
    );
    expect(text).toBe(
      [
        "Site measure 11 Dec 2026 (Sam):",
        "1. Above front door: 2400 × 600 mm, Brick, 3.2 m up, EWP",
        "2. Side wall: 6000 × 1200 mm, Colorbond, 2 m up, Ladder. Note: Downpipe in the middle",
      ].join("\n"),
    );
  });

  it("skips the parts left blank and marks a missing side with ?", () => {
    const text = formatSurvey([{ name: "Window", widthMm: 1500, heightMm: null, surface: null, groundMm: null, access: null, note: "" }], { units: "mm", by: "Sam", now });
    expect(text).toBe("Site measure 11 Dec 2026 (Sam):\n1. Window: 1500 × ? mm");
  });

  it("shows just the name when nothing else is known, and leaves out the person when unknown", () => {
    const text = formatSurvey([{ name: "Pylon", widthMm: null, heightMm: null, surface: null, groundMm: null, access: null, note: "" }], { units: "mm", by: " ", now });
    expect(text).toBe("Site measure 11 Dec 2026:\n1. Pylon");
  });

  it("uses inches and feet for an inch shop", () => {
    const text = formatSurvey([{ ...frontDoor, widthMm: 2438.4, heightMm: 609.6, groundMm: 3048 }], { units: "in", by: "Sam", now });
    expect(text).toBe('Site measure 11 Dec 2026 (Sam):\n1. Above front door: 96" × 24", Brick, 10 ft up, EWP');
  });

  it("keeps each spot on one line even if the note has line breaks", () => {
    const text = formatSurvey([{ ...frontDoor, note: "Awning\n  in the way" }], { units: "mm", by: "Sam", now });
    expect(text.split("\n")).toHaveLength(2);
    expect(text).toContain("Note: Awning in the way");
  });

  it("dates by Brisbane time, not UTC", () => {
    const lateUtc = new Date("2026-12-10T20:00:00Z"); // 6am 11 Dec in Brisbane
    expect(formatSurvey([frontDoor], { units: "mm", by: "", now: lateUtc })).toMatch(/^Site measure 11 Dec 2026:/);
  });
});

describe("appendToNotes", () => {
  it("adds after the old notes with a blank line, keeping them as they were", () => {
    expect(appendToNotes("Customer wants it by Xmas.\n\n", "Site measure …")).toBe("Customer wants it by Xmas.\n\nSite measure …");
  });

  it("starts the notes when there are none", () => {
    expect(appendToNotes(null, "Site measure …")).toBe("Site measure …");
    expect(appendToNotes("   ", "Site measure …")).toBe("Site measure …");
  });
});

describe("spotToMm", () => {
  it("converts mm shop sizes and metres off the ground", () => {
    const spot = surveySchema.parse({ jobId, spots: [{ ...blankInput, name: " Above front door ", width: "2400", height: "600", surface: "Brick", ground: "3.2", access: "EWP" }] }).spots[0];
    expect(spotToMm(spot, "mm")).toEqual(frontDoor);
  });

  it("converts inches and feet to mm", () => {
    const spot = surveySchema.parse({ jobId, spots: [{ ...blankInput, name: "Door", width: "96", height: "24", ground: "10" }] }).spots[0];
    expect(spotToMm(spot, "in")).toMatchObject({ widthMm: expect.closeTo(2438.4), heightMm: expect.closeTo(609.6), groundMm: expect.closeTo(3048), surface: null, access: null });
  });
});

describe("surveySchema", () => {
  it("needs a name and plain positive numbers", () => {
    const result = surveySchema.safeParse({ jobId, spots: [{ ...blankInput, width: "2,400", height: "0" }] });
    expect(result.success).toBe(false);
    if (result.success) return;
    const errors = surveyErrors(result.error);
    expect(errors["spots.0.name"]).toMatch(/name/);
    expect(errors["spots.0.width"]).toMatch(/numbers only/);
    expect(errors["spots.0.height"]).toMatch(/more than 0/);
  });

  it("needs at least one spot and only the listed surfaces", () => {
    expect(surveySchema.safeParse({ jobId, spots: [] }).success).toBe(false);
    expect(surveySchema.safeParse({ jobId, spots: [{ ...blankInput, name: "Wall", surface: "Steel" }] }).success).toBe(false);
  });
});

describe("nameFromEmail", () => {
  it("turns the email into a first name or full name", () => {
    expect(nameFromEmail("sam@shop.com.au")).toBe("Sam");
    expect(nameFromEmail("jake.morris@shop.com.au")).toBe("Jake Morris");
    expect(nameFromEmail("123@shop.com.au")).toBe("");
  });
});

describe("canMeasureUp", () => {
  it("lets owner, office and installer save, not designers", () => {
    expect(canMeasureUp("owner")).toBe(true);
    expect(canMeasureUp("office")).toBe(true);
    expect(canMeasureUp("installer")).toBe(true);
    expect(canMeasureUp("designer")).toBe(false);
  });
});
