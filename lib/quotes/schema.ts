import { z } from "zod";
import { toMm, type Units } from "@/lib/calc/units";
import { optionalUuid, requiredText } from "@/lib/forms";
import { length, MAX_MM } from "@/lib/proofs/schema";

/** Blank means 0; otherwise a number from 0 up to max. */
const amountOrZero = (label: string, max: number) =>
  z.preprocess(
    (v) => (v === "" || v === undefined ? 0 : v),
    z.coerce
      .number({ error: `${label} must be a number.` })
      .min(0, { error: `${label} can't be below 0.` })
      .max(max, { error: `${label} can be at most ${max.toLocaleString("en-AU")}.` }),
  );

export const quoteLineSchema = (units: Units) =>
  z
    .object({
      sign_type: requiredText("Sign type", 120),
      width: length("Width"),
      height: length("Height"),
      qty: z.coerce
        .number({ error: "Quantity must be a number." })
        .int({ error: "Use a whole number for quantity." })
        .min(1, { error: "Quantity must be at least 1." })
        .max(10_000, { error: "Quantity can be at most 10,000." }),
      product_id: optionalUuid,
      material_name: requiredText("Material", 160),
      vinyl_m2: amountOrZero("Vinyl m²", 10_000),
      vinyl_product_id: optionalUuid,
      labour_hours: amountOrZero("Labour hours", 1_000),
    })
    .transform(({ width, height, ...rest }) => ({
      ...rest,
      width_mm: Math.round(toMm(width, units) * 100) / 100,
      height_mm: Math.round(toMm(height, units) * 100) / 100,
    }))
    .refine((v) => v.width_mm <= MAX_MM && v.height_mm <= MAX_MM, { error: "Signs can be at most 100 m." });
