import { formatMoney } from "@/lib/calc/money";
import { formatLength } from "@/lib/calc/units";
import { quoteTotals } from "@/lib/calc/quote";
import { quoteMaterials, type PricedProduct } from "@/lib/calc/quote-lines";
import { can, type Role } from "@/lib/shops/roles";
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { QuoteLines, RatesNote, type ProductOption, type QuoteLine } from "./quote-lines";
import { QuotePdfButton } from "./quote-pdf-button";

export type QuoteJob = { id: string; number: string; title: string; customerName: string; contactName: string | null; siteAddress: string | null };

export async function QuoteSection({ job, role, shop }: { job: QuoteJob; role: Role; shop: Tables<"shops"> }) {
  const jobId = job.id;
  if (!can.manageQuotes(role)) return null;
  const supabase = await createClient();
  const [{ data: quote }, { data: productRows }] = await Promise.all([
    supabase
      .from("quotes")
      .select(
        "id, labour_rate_minor, markup_pct, tax_rate, quote_lines(id, sign_type, width_mm, height_mm, qty, product_id, material_name, vinyl_m2, vinyl_product_id, labour_hours, position)",
      )
      .eq("job_id", jobId)
      .maybeSingle(),
    supabase
      .from("products")
      .select(
        "id, name, active, price_minor, price_unit, roll_width_mm, roll_length_m, sheet_w_mm, sheet_h_mm, length_mm, category:material_categories(name, sold_by, default_waste_pct)",
      )
      .eq("shop_id", shop.id)
      .order("name"),
  ]);
  const num = (v: number | null) => (v === null ? null : Number(v));
  const products: PricedProduct[] = (productRows ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    soldBy: p.category?.sold_by ?? "unit",
    priceUnit: p.price_unit,
    wastePct: Number(p.category?.default_waste_pct ?? 0),
    rollWidthMm: num(p.roll_width_mm),
    rollLengthM: num(p.roll_length_m),
    sheetWMm: num(p.sheet_w_mm),
    sheetHMm: num(p.sheet_h_mm),
    lengthMm: num(p.length_mm),
    priceMinor: p.price_minor,
  }));
  const inUse = new Set((quote?.quote_lines ?? []).flatMap((l) => [l.product_id, l.vinyl_product_id]));
  const options: ProductOption[] = (productRows ?? [])
    .filter((p) => p.active || inUse.has(p.id))
    .map((p) => ({ id: p.id, name: p.name, category: p.category?.name ?? "Other", isRoll: p.category?.sold_by === "roll" }));

  const lines: QuoteLine[] = (quote?.quote_lines ?? [])
    .sort((a, b) => a.position - b.position)
    .map((l) => ({
      id: l.id,
      sign_type: l.sign_type,
      width_mm: Number(l.width_mm),
      height_mm: Number(l.height_mm),
      qty: l.qty,
      product_id: l.product_id,
      material_name: l.material_name,
      vinyl_m2: Number(l.vinyl_m2),
      vinyl_product_id: l.vinyl_product_id,
      labour_hours: Number(l.labour_hours),
    }));

  const priced = quoteMaterials(
    lines.map((l) => ({
      signType: l.sign_type,
      widthMm: l.width_mm,
      heightMm: l.height_mm,
      qty: l.qty,
      productId: l.product_id,
      vinylM2: l.vinyl_m2,
      vinylProductId: l.vinyl_product_id,
    })),
    products,
    { kerfMm: Number(shop.kerf_mm) },
  );
  const totals =
    quote && lines.length
      ? quoteTotals({
          materials: priced.materials,
          labourHours: lines.reduce((sum, l) => sum + l.labour_hours, 0),
          labourRateMinor: quote.labour_rate_minor,
          markupPct: Number(quote.markup_pct),
          taxRatePct: Number(quote.tax_rate),
        })
      : null;
  const money = (minor: number) => formatMoney(minor, shop.currency);
  const ratesOutOfDate =
    !!quote &&
    (quote.labour_rate_minor !== shop.labour_rate_minor ||
      Number(quote.markup_pct) !== Number(shop.markup_pct) ||
      Number(quote.tax_rate) !== Number(shop.tax_rate));

  const logoUrl =
    totals && shop.logo_path ? ((await supabase.storage.from("shop-assets").createSignedUrl(shop.logo_path, 60 * 60)).data?.signedUrl ?? null) : null;

  return (
    <section aria-labelledby="quote-h" className="flex flex-col gap-3">
      <h2 id="quote-h" className="font-heading text-xl font-bold">
        Quote
      </h2>
      <QuoteLines jobId={jobId} units={shop.units} lines={lines} products={options} />
      {quote && totals ? (
        <div className="card flex flex-col gap-2" aria-label="Quote total">
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
            <dt>Materials (at cost)</dt>
            <dd className="text-right">{money(totals.materialCostMinor)}</dd>
            <dt>Markup on materials ({Number(quote.markup_pct)}%)</dt>
            <dd className="text-right">{money(totals.markupMinor)}</dd>
            <dt>
              Labour ({lines.reduce((sum, l) => sum + l.labour_hours, 0)} h at {money(quote.labour_rate_minor)}/h)
            </dt>
            <dd className="text-right">{money(totals.labourMinor)}</dd>
            <dt className="font-semibold">Subtotal</dt>
            <dd className="text-right font-semibold">{money(totals.subtotalMinor)}</dd>
            <dt>
              {shop.tax_name} ({Number(quote.tax_rate)}%)
            </dt>
            <dd className="text-right">{money(totals.taxMinor)}</dd>
            <dt className="font-heading text-lg font-bold">Total</dt>
            <dd className="text-right font-heading text-lg font-bold">{money(totals.totalMinor)}</dd>
          </dl>
          {priced.notes.length ? (
            <div role="note" className="rounded-lg border border-danger px-3 py-2 text-danger">
              <p className="font-semibold">Some materials aren&apos;t in the total yet:</p>
              <ul className="list-disc pl-5 text-sm">
                {priced.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <QuotePdfButton
            logoUrl={logoUrl}
            input={{
              shop: { name: shop.name, address: shop.address, taxName: shop.tax_name },
              job: { number: job.number, title: job.title },
              customer: { name: job.customerName, contactName: job.contactName, siteAddress: job.siteAddress },
              lines: lines.map((l) => ({
                signType: l.sign_type,
                size: `${formatLength(l.width_mm, shop.units)} × ${formatLength(l.height_mm, shop.units)}`,
                qty: l.qty,
                material: l.material_name,
              })),
              totals: {
                subtotal: money(totals.subtotalMinor),
                tax: money(totals.taxMinor),
                total: money(totals.totalMinor),
                taxLabel: `${shop.tax_name} (${Number(quote.tax_rate)}%)`,
              },
            }}
          />
          <RatesNote jobId={jobId} outOfDate={ratesOutOfDate} noLabourRate={quote.labour_rate_minor === 0} taxName={shop.tax_name} />
        </div>
      ) : null}
    </section>
  );
}
