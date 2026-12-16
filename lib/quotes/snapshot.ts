import { z } from "zod";
import { depositMinor } from "@/lib/calc/deposit";
import { formatMoney } from "@/lib/calc/money";
import type { QuoteTotals } from "@/lib/calc/quote";
import { formatLength, type Units } from "@/lib/calc/units";
import type { QuotePdfInput } from "./pdf";

/**
 * The quote exactly as the customer was sent it. Saved with the quote when it is sent, so the customer's page
 * and PDF never change if prices in Materials or Settings change later.
 */
export type QuoteSnapshot = Omit<QuotePdfInput, "logo" | "brand"> & {
  totalMinor: number;
  currency: string;
};

type SnapshotInput = {
  shop: {
    name: string;
    address: string | null;
    taxName: string;
    currency: string;
    units: Units;
    depositPercent: number;
  };
  job: { number: string; title: string };
  customer: {
    name: string;
    contactName: string | null;
    siteAddress: string | null;
  };
  lines: {
    sign_type: string;
    width_mm: number;
    height_mm: number;
    qty: number;
    material_name: string;
  }[];
  totals: QuoteTotals;
  taxRate: number;
  date: string;
};

export function quoteSnapshot(p: SnapshotInput): QuoteSnapshot {
  const money = (minor: number) => formatMoney(minor, p.shop.currency);
  const { totalMinor } = p.totals;
  return {
    shop: {
      name: p.shop.name,
      address: p.shop.address,
      taxName: p.shop.taxName,
    },
    job: p.job,
    customer: p.customer,
    date: p.date,
    lines: p.lines.map((l) => ({
      signType: l.sign_type,
      size: `${formatLength(l.width_mm, p.shop.units)} × ${formatLength(l.height_mm, p.shop.units)}`,
      qty: l.qty,
      material: l.material_name,
    })),
    totals: {
      subtotal: money(p.totals.subtotalMinor),
      tax: money(p.totals.taxMinor),
      total: money(totalMinor),
      taxLabel: `${p.shop.taxName} (${p.taxRate}%)`,
    },
    deposit:
      p.shop.depositPercent > 0 && totalMinor > 0
        ? {
            amount: money(depositMinor(totalMinor, p.shop.depositPercent)),
            percent: p.shop.depositPercent,
          }
        : null,
    totalMinor,
    currency: p.shop.currency,
  };
}

/** Today's date the way it's printed on quotes. */
export function quoteDate(now = new Date()): string {
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Australia/Brisbane",
  }).format(now);
}

const text = z.string().max(500);
const maybe = text.nullable();

/** Checks a saved snapshot before the customer's page shows it. */
export const quoteSnapshotSchema = z.object({
  shop: z.object({ name: text, address: maybe, taxName: text }),
  job: z.object({ number: text, title: text }),
  customer: z.object({ name: text, contactName: maybe, siteAddress: maybe }),
  date: text,
  lines: z
    .array(
      z.object({
        signType: text,
        size: text,
        qty: z.number().int(),
        material: text,
      }),
    )
    .min(1),
  totals: z.object({ subtotal: text, tax: text, total: text, taxLabel: text }),
  deposit: z.object({ amount: text, percent: z.number() }).nullable(),
  totalMinor: z.number().int(),
  currency: text,
});

/** Decline reason / accept note limits, shared by the customer page and the office "Customer said…" box. */
export const quoteAnswerSchema = z
  .object({
    accept: z.boolean(),
    name: z
      .string({ error: "Type your full name." })
      .trim()
      .min(2, { error: "Type your full name." })
      .max(120, { error: "That name is too long." })
      .regex(/\p{L}/u, { error: "Type your full name." }),
    agree: z.boolean().optional(),
    comment: z
      .string()
      .trim()
      .max(2000, { error: "Keep it under 2000 characters." })
      .optional()
      .transform((v) => v || null),
  })
  .superRefine((v, ctx) => {
    if (!v.accept && !v.comment)
      ctx.addIssue({
        code: "custom",
        path: ["comment"],
        message: "Tell the sign shop why, so they can help.",
      });
  });
export type QuoteAnswerInput = z.input<typeof quoteAnswerSchema>;
