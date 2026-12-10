import { z } from "zod";
import { can, type Role } from "@/lib/shops/roles";
import { formatLength, toMm, type Units } from "@/lib/calc/units";

/** "Measure up" site survey (BRAINSTORM 2.6). Saved as a dated text block at the end of the job notes, no database change. */

export const SURFACES = ["Brick", "Colorbond", "Glass", "Render", "Timber", "Other"] as const;
export const ACCESS = ["Ladder", "Scaffold", "EWP", "Ground"] as const;
export type Surface = (typeof SURFACES)[number];
export type Access = (typeof ACCESS)[number];

/** Same limit as the notes box on the job form, so the job can still be edited and saved afterwards. */
export const NOTES_MAX = 2000;
export const MAX_SPOTS = 30;

/** Owner and office, plus the installer the job is assigned to (the database only lets them update their own jobs). Not designers. */
export function canMeasureUp(role: Role): boolean {
  return can.manageQuotes(role) || role === "installer";
}

/** Width and height are typed in the shop's units; height off the ground in metres (mm shops) or feet (inch shops). */
export function surveyUnitLabels(units: Units): { size: string; ground: string } {
  return units === "in" ? { size: "in", ground: "ft" } : { size: "mm", ground: "m" };
}

const MM_PER_FOOT = 304.8;

/** One sign spot after checking, with every length in mm. */
export type SurveySpot = {
  name: string;
  widthMm: number | null;
  heightMm: number | null;
  surface: Surface | null;
  groundMm: number | null;
  access: Access | null;
  note: string;
};

const numberText = (label: string) =>
  z
    .string()
    .trim()
    .max(12, { error: `${label} is too long.` })
    .refine((v) => v === "" || /^\d+(\.\d+)?$/.test(v), { error: `${label}: use numbers only, e.g. 2400.` })
    .refine((v) => v === "" || Number(v) > 0, { error: `${label} must be more than 0.` });

const spotInput = z.object({
  name: z.string().trim().min(1, { error: "Give this spot a name, e.g. Above front door." }).max(100, { error: "Keep the name under 100 characters." }),
  width: numberText("Width"),
  height: numberText("Height"),
  surface: z.union([z.enum(SURFACES), z.literal("")]),
  ground: numberText("Height off ground"),
  access: z.union([z.enum(ACCESS), z.literal("")]),
  note: z.string().trim().max(300, { error: "Keep the note under 300 characters." }),
});
export type SpotInput = z.input<typeof spotInput>;

export const surveySchema = z.object({
  jobId: z.uuid({ error: "This job link isn't right. Go back to Jobs and open the job again." }),
  spots: z
    .array(spotInput)
    .min(1, { error: "Add at least one sign spot." })
    .max(MAX_SPOTS, { error: `That's a lot of spots. Save these ${MAX_SPOTS}, then add the rest.` }),
});

/** Field errors keyed like "spots.0.name", so the form can show each one next to its box. */
export function surveyErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length ? issue.path.map(String).join(".") : "form";
    out[key] ??= issue.message;
  }
  return out;
}

const toNumber = (v: string) => (v === "" ? null : Number(v));

/** Converts what was typed (shop units, metres or feet off the ground) to mm. */
export function spotToMm(spot: z.output<typeof spotInput>, units: Units): SurveySpot {
  const w = toNumber(spot.width);
  const h = toNumber(spot.height);
  const g = toNumber(spot.ground);
  return {
    name: spot.name,
    widthMm: w === null ? null : toMm(w, units),
    heightMm: h === null ? null : toMm(h, units),
    surface: spot.surface || null,
    groundMm: g === null ? null : units === "in" ? g * MM_PER_FOOT : g * 1000,
    access: spot.access || null,
    note: spot.note,
  };
}

function formatSize(widthMm: number | null, heightMm: number | null, units: Units): string | null {
  if (widthMm === null && heightMm === null) return null;
  const one = (mm: number | null) => (mm === null ? "?" : units === "mm" ? String(Math.round(mm)) : formatLength(mm, "in"));
  return units === "mm" ? `${one(widthMm)} × ${one(heightMm)} mm` : `${one(widthMm)} × ${one(heightMm)}`;
}

function formatGround(mm: number, units: Units): string {
  const value = units === "in" ? mm / MM_PER_FOOT : mm / 1000;
  return `${Math.round(value * 100) / 100} ${units === "in" ? "ft" : "m"} up`;
}

/** "sam@…" → "Sam", "jake.morris@…" → "Jake Morris". Empty when there's nothing usable. */
export function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  return local
    .split(/[._\-+\d]+/)
    .filter((p) => /[a-z]/i.test(p))
    .slice(0, 3)
    .map((p) => p[0].toUpperCase() + p.slice(1).toLowerCase())
    .join(" ");
}

/** "11 Dec 2026", in Brisbane time like the rest of the app. */
export function surveyDate(now: Date): string {
  return new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "Australia/Brisbane" }).format(now);
}

/** The text block that goes into the job notes, one numbered line per spot. Parts left blank are skipped. */
export function formatSurvey(spots: SurveySpot[], opts: { units: Units; by: string; now: Date }): string {
  const who = opts.by.trim() ? ` (${opts.by.trim()})` : "";
  const lines = spots.map((s, i) => {
    const parts = [
      formatSize(s.widthMm, s.heightMm, opts.units),
      s.surface,
      s.groundMm === null ? null : formatGround(s.groundMm, opts.units),
      s.access,
    ].filter((p): p is string => Boolean(p));
    const note = s.note.replace(/\s+/g, " ").trim();
    const name = s.name.replace(/\s+/g, " ").trim();
    let line = `${i + 1}. ${name}`;
    if (parts.length) line += `: ${parts.join(", ")}`;
    if (note) line += `. Note: ${note}`;
    return line;
  });
  return [`Site measure ${surveyDate(opts.now)}${who}:`, ...lines].join("\n");
}

/** Adds the block after what's already in the notes, with a blank line between. Never changes the old text. */
export function appendToNotes(existing: string | null, block: string): string {
  const old = (existing ?? "").replace(/\s+$/, "");
  return old ? `${old}\n\n${block}` : block;
}
