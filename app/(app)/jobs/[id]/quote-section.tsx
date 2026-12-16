import Link from "next/link";
import { HelpTip } from "@/components/help";
import { formatMoney } from "@/lib/calc/money";
import { emailConfigured } from "@/lib/email/send";
import { quoteCheck } from "@/lib/quotes/quote-check";
import { quoteDate, quoteSnapshot, quoteSnapshotSchema } from "@/lib/quotes/snapshot";
import { PRICED_PRODUCT_COLUMNS, priceQuote, toPricedProduct } from "@/lib/quotes/totals";
import { can, type Role } from "@/lib/shops/roles";
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { QuoteLines, RatesNote, type ProductOption, type QuoteLine } from "./quote-lines";
import { QuotePdfButton } from "./quote-pdf-button";
import { QuoteSend, type QuoteSendData } from "./quote-send";

export type QuoteJob = {
  id: string;
  number: string;
  title: string;
  customerName: string;
  contactName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  siteAddress: string | null;
};

export async function QuoteSection({ job, role, shop }: { job: QuoteJob; role: Role; shop: Tables<"shops"> }) {
  const jobId = job.id;
  if (!can.manageQuotes(role)) return null;
  const supabase = await createClient();
  const [{ data: quote }, { data: productRows }] = await Promise.all([
    supabase
      .from("quotes")
      .select(
        "id, labour_rate_minor, markup_pct, tax_rate, status, sent_at, sent_snapshot, answered_at, answered_name, answered_comment, answered_via, quote_links(expires_at, revoked), quote_lines(id, sign_type, width_mm, height_mm, qty, product_id, material_name, vinyl_m2, vinyl_product_id, labour_hours, position)",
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
  const check =
    quote && priced
      ? quoteCheck({
          markupMinor: priced.totals.markupMinor,
          subtotalMinor: priced.totals.subtotalMinor,
          labourRateMinor: quote.labour_rate_minor,
          markupPct: Number(quote.markup_pct),
        })
      : null;
  const ratesOutOfDate =
    !!quote &&
    (quote.labour_rate_minor !== shop.labour_rate_minor ||
      Number(quote.markup_pct) !== Number(shop.markup_pct) ||
      Number(quote.tax_rate) !== Number(shop.tax_rate));

  const status = (quote?.status ?? "draft") as QuoteSendData["status"];
  const locked = status !== "draft";
  // A sent quote's PDF is exactly what the customer got; a draft's is priced from today's numbers.
  const sent = quote?.sent_snapshot ? quoteSnapshotSchema.safeParse(quote.sent_snapshot) : null;
  const pdfInput = sent?.success
    ? sent.data
    : quote && priced
      ? quoteSnapshot({
          shop: { name: shop.name, address: shop.address, taxName: shop.tax_name, currency: shop.currency, units: shop.units, depositPercent: shop.deposit_percent },
          job: { number: job.number, title: job.title },
          customer: { name: job.customerName, contactName: job.contactName, siteAddress: job.siteAddress },
          lines,
          totals: priced.totals,
          taxRate: Number(quote.tax_rate),
          date: quoteDate(),
        })
      : null;
  const liveLink = (quote?.quote_links ?? []).find((l) => !l.revoked);
  const send: QuoteSendData = {
    jobId,
    jobTitle: job.title,
    shopName: shop.name,
    status,
    sentAt: quote?.sent_at ?? null,
    sentTotal: sent?.success ? sent.data.totals.total : null,
    linkExpiresAt: liveLink?.expires_at ?? null,
    answer:
      quote?.answered_at && quote.answered_name
        ? { name: quote.answered_name, at: quote.answered_at, via: quote.answered_via === "shop" ? "shop" : "link", comment: quote.answered_comment }
        : null,
    customer: { email: job.customerEmail, phone: job.customerPhone, contactName: job.contactName },
    emailReady: emailConfigured(),
    unpriced: Boolean(priced?.notes.length),
  };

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
      {locked ? (
        <p className="text-sm text-muted">The quote is locked because it has been sent. Press &ldquo;Change the quote&rdquo; below to edit it.</p>
      ) : null}
      <QuoteLines jobId={jobId} units={shop.units} lines={lines} products={options} locked={locked} />
      {quote && priced ? (
        <div className="card flex flex-col gap-2" aria-label="Quote total">
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
            <dt className="flex items-center gap-1.5">
              Materials (at cost)
              <HelpTip essential label="at cost">
                What you pay suppliers, ex {shop.tax_name}: whole sheets and lengths, and roll metres plus waste %.
              </HelpTip>
            </dt>
            <dd className="text-right">{money(priced.totals.materialCostMinor)}</dd>
            <dt className="flex items-center gap-1.5">
              Markup on materials ({Number(quote.markup_pct)}%)
              <HelpTip essential label="markup">Your profit on materials, added to the cost. A 40% markup on $100 of materials adds $40.</HelpTip>
            </dt>
            <dd className="text-right">{money(priced.totals.markupMinor)}</dd>
            <dt className="flex items-center gap-1.5">
              Labour ({priced.labourHours} h at {money(quote.labour_rate_minor)}/h)
              <HelpTip essential label="the labour line">All the lines&apos; labour hours added up, times the labour rate saved on this quote.</HelpTip>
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
          {check && check.markupSharePct !== null ? (
            <p className="text-sm text-muted">
              Markup is {check.markupSharePct}% of the price before {shop.tax_name}.
            </p>
          ) : null}
          {check?.warnings.length ? (
            <div role="status" aria-label="Quote check" className="rounded-lg border-2 border-amber-500 bg-amber-50 px-3 py-2 text-amber-900 dark:bg-amber-950 dark:text-amber-100">
              <ul className="flex flex-col gap-1 text-sm">
                {check.warnings.includes("no-labour-rate") ? (
                  <li className="flex items-start gap-1.5">
                    <WarnIcon />
                    <span>
                      <strong>Check:</strong> Labour rate is $0, so labour isn&apos;t charged.{" "}
                      {can.manageShop(role) ? (
                        <Link href="/settings" className="font-semibold underline">
                          Set it in Settings.
                        </Link>
                      ) : (
                        "Set it in Settings."
                      )}
                    </span>
                  </li>
                ) : null}
                {check.warnings.includes("no-markup") ? (
                  <li className="flex items-start gap-1.5">
                    <WarnIcon />
                    <span>
                      <strong>Check:</strong> Markup is 0%, so materials are sold at cost.
                    </span>
                  </li>
                ) : null}
              </ul>
            </div>
          ) : null}
          {priced.notes.length ? (
            <div role="note" className="rounded-lg border border-danger px-3 py-2 text-danger">
              <p className="flex items-center gap-1.5 font-semibold">
                Not all priced: some materials aren&apos;t in the total yet
                <HelpTip essential label="not all priced">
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
          {pdfInput ? <QuotePdfButton logoUrl={logoUrl} input={{ ...pdfInput, brand: shop.brand_color }} /> : null}
          {locked ? null : <RatesNote jobId={jobId} outOfDate={ratesOutOfDate} noLabourRate={false} taxName={shop.tax_name} />}
        </div>
      ) : null}
      {quote && priced ? <QuoteSend data={send} /> : null}
    </section>
  );
}

function WarnIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="mt-0.5 h-4 w-4 shrink-0">
      <path d="M10 1.5 19 18H1L10 1.5Zm-1 6v5h2v-5H9Zm0 6.5v2h2v-2H9Z" />
    </svg>
  );
}
