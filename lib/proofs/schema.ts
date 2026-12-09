import { z } from "zod";
import { toMm, type Units } from "@/lib/calc/units";
import { optionalText, requiredText, optionalUuid } from "@/lib/forms";

export const length = (label: string) =>
  z.coerce
    .number({ error: `${label} must be a number.` })
    .gt(0, { error: `${label} must be more than 0.` });

export const MAX_MM = 100_000;

export const sizeSchema = (units: Units) =>
  z
    .object({ width: length("Width"), height: length("Height") })
    .transform((v) => ({
      width_mm: Math.round(toMm(v.width, units) * 100) / 100,
      height_mm: Math.round(toMm(v.height, units) * 100) / 100,
    }))
    .refine((v) => v.width_mm <= MAX_MM && v.height_mm <= MAX_MM, { error: "Signs can be at most 100 m." });

export const signItemSchema = (units: Units) =>
  z
    .object({
      name: requiredText("Sign name", 120),
      width: length("Width"),
      height: length("Height"),
      qty: z.coerce.number().int({ error: "Use a whole number." }).min(1).max(10_000),
      fixing: optionalText(300),
      notes: optionalText(1000),
    })
    .transform(({ width, height, ...rest }) => ({
      ...rest,
      width_mm: Math.round(toMm(width, units) * 100) / 100,
      height_mm: Math.round(toMm(height, units) * 100) / 100,
    }))
    .refine((v) => v.width_mm <= MAX_MM && v.height_mm <= MAX_MM, { error: "Signs can be at most 100 m." });

export const COVERAGES = ["full_face", "lettering", "backing", "frame"] as const;
export const COVERAGE_LABELS: Record<(typeof COVERAGES)[number], string> = {
  full_face: "Full face",
  lettering: "Lettering",
  backing: "Backing / substrate",
  frame: "Frame",
};

export const materialSchema = z.object({
  product_id: optionalUuid,
  material_name: requiredText("Material", 160),
  coverage: z.enum(COVERAGES, { error: "Choose what this material covers." }),
  colour_code: optionalText(120),
  coverage_pct: z
    .union([z.literal(""), z.undefined(), z.coerce.number()])
    .transform((v) => (v === "" || v === undefined ? null : v))
    .refine((v) => v === null || (v > 0 && v <= 100), { error: "Coverage must be between 1 and 100%." }),
});

export const mockupSchema = z.object({
  x: z.number().min(-1).max(2),
  y: z.number().min(-1).max(2),
  width: z.number().gt(0).max(3),
  rotation: z.number().min(-360).max(360),
});

export const artworkSchema = z.object({
  path: z.string().min(1).max(500),
  name: z.string().min(1).max(300),
  kind: z.enum(["pdf", "svg", "png", "jpg"]),
  pxWidth: z.number().int().positive().nullable(),
  pxHeight: z.number().int().positive().nullable(),
  previewPath: z.string().min(1).max(500).nullable(),
  suggestedWidthMm: z.number().positive().nullable(),
  suggestedHeightMm: z.number().positive().nullable(),
});
