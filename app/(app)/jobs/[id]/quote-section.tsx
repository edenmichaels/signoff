import { HelpTip } from "@/components/help";
import { depositMinor } from "@/lib/calc/deposit";
import { formatMoney } from "@/lib/calc/money";
import { formatLength } from "@/lib/calc/units";
import { PRICED_PRODUCT_COLUMNS, priceQuote, toPricedProduct } from "@/lib/quotes/totals";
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
      .select(PRICED_PRODUCT_COLUMNS)
      .eq("shop_id", shop.id)
      .order("name"),
  ]);
  const products = (productRows ?? []).map(toPricedProduct);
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

  const priced = quote ? priceQuote(quote, products, { kerfMm: Number(shop.kerf_mm) }) : null;
  const money = (minor: number) => formatMoney(minor, shop.currency);
  const ratesOutOfDate =
    !!quote &&
    (quote.labour_rate_minor !== shop.labour_rate_minor ||
      Number(quote.markup_pct) !== Number(shop.markup_pct) ||
      Number(quote.tax_rate) !== Number(shop.tax_rate));

  const logoUrl =
    priced && shop.logo_path ? ((await supabase.storage.from("shop-assets").createSignedUrl(shop.logo_path, 60 * 60)).data?.signedUrl ?? null) : null;

  return (
    <section aria-labelledby="quote-h" className="flex flex-col gap-3">
      <div className="flex items-center gap-1.5">
        <h2 id="quote-h" className="font-heading text-xl font-bold">
          Quote
        </h2>
        <HelpTip label="the quote">
          Add a line per sign. Prices come from your Materials list and Settings rates. Then download the quote PDF.
        </HelpTip>
      </div>
      <QuoteLines jobId={jobId} units={shop.units} lines={lines} products={options} />
      {quote && priced ? (
        <div className="card flex flex-col gap-2" aria-label="Quote total">
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
            <dt className="flex items-center gap-1.5">
              Materials (at cost)
              <HelpTip label="at cost">
                What you pay suppliers, ex {shop.tax_name}: whole sheets and lengths, and roll metres plus waste %.
              </HelpTip>
            </dt>
            <dd className="text-right">{money(priced.totals.materialCostMinor)}</dd>
            <dt className="flex items-center gap-1.5">
              Markup on materials ({Number(quote.markup_pct)}%)
              <HelpTip label="markup">Your profit on materials, added to the cost. A 40% markup on $100 of materials adds $40.</HelpTip>
            </dt>
            <dd className="text-right">{money(priced.totals.markupMinor)}</dd>
            <dt className="flex items-center gap-1.5">
              Labour ({priced.labourHours} h at {money(quote.labour_rate_minor)}/h)
              <HelpTip label="the labour line">All the lines&apos; labour hours added up, times the labour rate saved on this quote.</HelpTip>
            </dt>
            <dd className="text-right">{money(priced.totals.labourMinor)}</dd>
            <dt className="font-semibold">Subtotal</dt>
            <dd className="text-right font-semibold">{money(priced.totals.subtotalMinor)}</dd>
            <dt>
              {shop.tax_name} ({Number(quote.tax_rate)}%)
            </dt>
            <dd className="text-right">{money(priced.totals.taxMinor)}</dd>
            <dt className="font-heading text-lg font-bold">Total</dt>
            <dd className="text-right font-heading text-lg font-bold">{money(priced.totals.totalMinor)}</dd>
          </dl>
          {priced.notes.length ? (
            <div role="note" className="rounded-lg border border-danger px-3 py-2 text-danger">
              <p className="flex items-center gap-1.5 font-semibold">
                Not all priced: some materials aren&apos;t in the total yet
                <HelpTip label="not all priced">
                  The total is too low until every material and vinyl is priced from your Materials list. Fix each one below.
                </HelpTip>
              </p>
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
                subtotal: money(priced.totals.subtotalMinor),
                tax: money(priced.totals.taxMinor),
                total: money(priced.totals.totalMinor),
                taxLabel: `${shop.tax_name} (${Number(quote.tax_rate)}%)`,
              },
              deposit:
                shop.deposit_percent > 0 && priced.totals.totalMinor > 0
                  ? { amount: money(depositMinor(priced.totals.totalMinor, shop.deposit_percent)), percent: shop.deposit_percent }
                  : null,
            }}
          />
          <RatesNote jobId={jobId} outOfDate={ratesOutOfDate} noLabourRate={quote.labour_rate_minor === 0} taxName={shop.tax_name} />
        </div>
      ) : null}
    </section>
  );
}
