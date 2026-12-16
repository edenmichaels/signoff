import { z } from "zod";
import { normaliseHex } from "@/lib/brand/colours";
import { parseMoneyToMinor } from "@/lib/calc/money";
import { optionalText, requiredText } from "@/lib/forms";
import { ROLES } from "./roles";

export const shopSettingsSchema = z.object({
  name: requiredText("Shop name", 120),
  address: optionalText(500),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, { error: "Use a 3-letter currency code, like AUD or NZD." }),
  tax_name: requiredText("Tax name", 20),
  tax_rate: z.coerce
    .number({ error: "Enter the tax rate as a number." })
    .min(0, { error: "Tax rate can't be below 0%." })
    .max(100, { error: "Tax rate can't be over 100%." }),
  units: z.enum(["mm", "in"], { error: "Choose mm or inches." }),
  approval_expiry_days: z.coerce
    .number()
    .int({ error: "Use whole days." })
    .min(1, { error: "At least 1 day." })
    .max(365, { error: "At most 365 days." }),
  approval_reminder_days: z.coerce
    .number()
    .int({ error: "Use whole days." })
    .min(0, { error: "Use 0 to turn reminders off." })
    .max(60, { error: "At most 60 days." }),
  proof_disclaimer: optionalText(1000),
  kerf_mm: z.preprocess(
    (v) => (v === undefined || v === "" ? 3 : v),
    z.coerce
      .number({ error: "Enter the saw blade width in mm." })
      .min(0, { error: "Can't be below 0 mm." })
      .max(20, { error: "At most 20 mm." }),
  ),
  labour_rate: z.preprocess(
    (v) => (v === undefined || v === "" ? "0" : v),
    z
      .string()
      .trim()
      .transform((v, ctx) => {
        const minor = parseMoneyToMinor(v);
        if (minor === null) {
          ctx.addIssue({ code: "custom", message: "Enter the hourly rate like 85.00." });
          return z.NEVER;
        }
        return minor;
      })
      .refine((v) => v <= 10_000_000, { error: "At most 100,000 an hour." }),
  ),
  markup_pct: z.preprocess(
    (v) => (v === undefined || v === "" ? 0 : v),
    z.coerce
      .number({ error: "Enter the markup as a number." })
      .min(0, { error: "Markup can't be below 0%." })
      .max(500, { error: "Markup can be at most 500%." }),
  ),
  deposit_percent: z.preprocess(
    (v) => (v === undefined || v === "" ? 0 : v),
    z.coerce
      .number({ error: "Enter the deposit as a whole number." })
      .int({ error: "Use a whole number, like 50." })
      .min(0, { error: "Use 0 for no deposit." })
      .max(100, { error: "Deposit can be at most 100%." }),
  ),
});
export type ShopSettings = z.infer<typeof shopSettingsSchema>;

export const newShopSchema = shopSettingsSchema.pick({
  name: true,
  currency: true,
  tax_name: true,
  tax_rate: true,
  units: true,
});

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email({ error: "Enter a valid email address." })),
  role: z.enum(ROLES, { error: "Choose a role." }),
});

const colour = (label: string) =>
  z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (!v?.trim()) return null;
      const hex = normaliseHex(v);
      if (!hex) {
        ctx.addIssue({ code: "custom", message: `${label}: use a colour code like #C2410C, or pick one with the colour button.` });
        return z.NEVER;
      }
      return hex;
    });

/** Settings → Company colours. Blank means SignOff's own orange and yellow. */
export const shopColoursSchema = z.object({
  brand_color: colour("Main colour"),
  highlight_color: colour("Highlight colour"),
});
