import { z } from "zod";
import { parseMoneyToMinor } from "@/lib/calc/money";
import { optionalText, requiredText } from "@/lib/forms";

const optionalNumber = (label: string) =>
  z
    .string()
    .trim()
    .optional()
    .transform((v, ctx) => {
      if (!v) return null;
      const n = Number(v.replace(/,/g, ""));
      if (!Number.isFinite(n) || n <= 0) {
        ctx.addIssue({ code: "custom", message: `${label} must be a number above 0.` });
        return z.NEVER;
      }
      return n;
    });

export const supplierSchema = z.object({
  name: requiredText("Supplier name", 120),
  branch: optionalText(120),
  phone: z
    .string({ error: "Phone number is required." })
    .trim()
    .min(1, { error: "Phone number is required." })
    .refine((v) => v.replace(/\D/g, "").length >= 6, { error: "That phone number looks too short." }),
  email: z
    .string({ error: "Email is required." })
    .trim()
    .toLowerCase()
    .min(1, { error: "Email is required." })
    .pipe(z.email({ error: "Enter a valid email address." })),
  website: optionalText(300),
  address: optionalText(500),
  notes: optionalText(2000),
  /** Set when the supplier was picked from the map finder. */
  osm_id: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(z.string().regex(/^(node|way|relation)\/\d+$/, { error: "Bad map listing." }).nullable()),
});
export type SupplierInput = z.infer<typeof supplierSchema>;

export const PRICE_UNITS = ["per_lm", "per_roll", "per_sheet", "per_length", "per_unit"] as const;
export const PRICE_UNIT_LABELS: Record<(typeof PRICE_UNITS)[number], string> = {
  per_lm: "per linear metre",
  per_roll: "per roll",
  per_sheet: "per sheet",
  per_length: "per length",
  per_unit: "each",
};

export const productSchema = z.object({
  category_id: z.uuid({ error: "Choose a category." }),
  supplier_id: z.uuid({ error: "Choose a supplier." }),
  name: requiredText("Product name", 160),
  supplier_code: optionalText(80),
  colour_name: optionalText(80),
  colour_code: optionalText(80),
  roll_width_mm: optionalNumber("Roll width"),
  roll_length_m: optionalNumber("Roll length"),
  sheet_w_mm: optionalNumber("Sheet width"),
  sheet_h_mm: optionalNumber("Sheet height"),
  length_mm: optionalNumber("Length"),
  price: z
    .string({ error: "Price is required." })
    .trim()
    .transform((v, ctx) => {
      const minor = parseMoneyToMinor(v);
      if (minor === null) {
        ctx.addIssue({ code: "custom", message: "Enter the price like 12.99." });
        return z.NEVER;
      }
      if (minor > 100_000_000) {
        ctx.addIssue({ code: "custom", message: "That price is over $1,000,000. Check it and try again." });
        return z.NEVER;
      }
      return minor;
    }),
  price_unit: z.enum(PRICE_UNITS, { error: "Choose how it's priced." }),
  indoor_outdoor: z
    .enum(["indoor", "outdoor", "both", ""])
    .optional()
    .transform((v) => (v ? v : null)),
  life_years: optionalNumber("Life"),
  needs_laminate_outdoors: z
    .union([z.literal("on"), z.literal("true"), z.literal("false"), z.literal(""), z.boolean()])
    .optional()
    .transform((v) => v === "on" || v === "true" || v === true),
  film_type: z
    .enum(["cast", "calendered", ""])
    .optional()
    .transform((v) => (v ? v : null)),
  install_notes: optionalText(2000),
  datasheet_url: optionalText(500).refine((v) => v === null || /^https?:\/\/\S+\.\S+/i.test(v), {
    error: "Enter the full web address, starting with https://",
  }),
}).refine((p) => p.price_unit !== "per_roll" || p.roll_length_m !== null, {
  error: "Enter the roll length so rolls can be worked out.",
  path: ["roll_length_m"],
});
export type ProductInput = z.infer<typeof productSchema>;

/** Product fields as the database wants them. */
export function productRow(p: ProductInput) {
  const { price, ...rest } = p;
  return { ...rest, price_minor: price };
}
