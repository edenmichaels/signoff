import Link from "next/link";
import { HelpTip } from "@/components/help";
import { formatMoney } from "@/lib/calc/money";
import { materialWarnings, type WarningProduct } from "@/lib/calc/warnings";
import { formatQty } from "@/lib/materials/format";
import { orderRef } from "@/lib/materials/order-email";
import { differenceText, quotedVsOrdered } from "@/lib/materials/quoted-vs-ordered";
import { PRICED_PRODUCT_COLUMNS, priceQuote, toPricedProduct } from "@/lib/quotes/totals";
import { can, type Role } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { InRackBox, MaterialsButtons } from "./materials-controls";

/** Only show an estimate when the quantity is in the same unit the price is. */
const PRICED_BY: Record<string, string> = { lm: "per_lm", roll: "per_roll", sheet: "per_sheet", length: "per_length", each: "per_unit" };

const ORDER_STATUS = { draft: "On an order, not sent yet", sent: "Ordered", received: "Arrived" } as const;

export async function MaterialsSection({
  job,
  role,
  currency,
}: {
  job: { id: string; shop_id: string; is_outdoor: boolean; is_curved: boolean };
  role: Role;
  currency: string;
}) {
  if (!can.seeMaterials(role)) return null;
  const manage = can.manageMaterials(role);
  const supabase = await createClient();
  const [{ data: rows }, { data: proofs }, compare] = await Promise.all([
    supabase
      .from("job_materials")
      .select(
        "id, qty, unit, note, in_rack, order_line_id, product:products(name, colour_code, price_minor, price_unit, supplier:suppliers(name)), order_line:material_order_lines(unit_price_minor, order:material_orders(id, status))",
      )
      .eq("job_id", job.id)
      .order("created_at"),
    supabase
      .from("proofs")
      .select(
        "status, created_at, sign_items(sign_item_materials(product:products(name, indoor_outdoor, needs_laminate_outdoors, film_type, category:material_categories(name, group))))",
      )
      .eq("job_id", job.id)
      .neq("status", "superseded")
      .order("created_at", { ascending: false }),
    manage ? quoteMaterialCost(supabase, job) : null,
  ]);
  const proof = proofs?.find((p) => p.status === "approved") ?? proofs?.[0];
  const chosen: WarningProduct[] = [];
  for (const item of proof?.sign_items ?? []) {
    for (const m of item.sign_item_materials) {
      if (!m.product?.category) continue;
      chosen.push({
        name: m.product.name,
        group: m.product.category.group,
        categoryName: m.product.category.name,
        indoorOutdoor: m.product.indoor_outdoor,
        needsLaminateOutdoors: m.product.needs_laminate_outdoors,
        filmType: m.product.film_type,
      });
    }
  }
  const warnings = materialWarnings({ outdoor: job.is_outdoor, curved: job.is_curved }, chosen);
  const list = rows ?? [];
  const toOrder = list.filter((r) => !r.in_rack && !r.order_line_id).length;
  const money = (minor: number) => formatMoney(minor, currency);
  const vs = compare
    ? quotedVsOrdered(
        compare.quotedMinor,
        list.flatMap((r) => (r.order_line ? [{ qty: Number(r.qty), unitPriceMinor: r.order_line.unit_price_minor }] : [])),
      )
    : null;

  return (
    <section aria-labelledby="materials-h" className="flex flex-col gap-3">
      <div className="flex items-center gap-1.5">
        <h2 id="materials-h" className="font-heading text-xl font-bold">
          Materials
        </h2>
        <HelpTip label="the materials list">
          Work out what to buy from the proof, tick what&apos;s already in the rack, then add the rest to supplier orders.
        </HelpTip>
      </div>
      <p className="text-sm text-muted">
        {job.is_outdoor ? "Outdoor job" : "Indoor job"}
        {job.is_curved ? ", curved surface or vehicle" : ""}.{" "}
        {can.createJobs(role) ? (
          <>
            Change this under{" "}
            <a href="#edit-h" className="font-semibold text-accent underline">
              Edit job details
            </a>
            .
          </>
        ) : null}
      </p>
      {warnings.length ? (
        <div role="note" aria-label="Material warnings" className="rounded-lg border-2 border-amber-500 bg-amber-50 p-3 dark:bg-amber-950">
          <p className="flex items-center gap-1.5 font-semibold">
            Check these materials:
            <HelpTip label="these warnings">
              Based on the job&apos;s indoor/outdoor and curved settings. Fix by picking another material on the proof.
            </HelpTip>
          </p>
          <ul className="list-disc pl-5">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {list.length ? (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
                <th>Material</th>
                <th>Supplier</th>
                <th>Need to buy</th>
                <th>Estimate (ex tax)</th>
                <th>Already in the rack?</th>
                <th>Order status</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => {
                const order = r.order_line?.order ?? null;
                const price =
                  r.product && PRICED_BY[r.unit] === r.product.price_unit
                    ? formatMoney(Math.round(Number(r.qty) * r.product.price_minor), currency)
                    : "";
                return (
                  <tr key={r.id}>
                    <td>
                      <span className="font-semibold">{r.product?.name}</span>
                      {r.product?.colour_code ? <span className="text-muted"> ({r.product.colour_code})</span> : null}
                    </td>
                    <td>{r.product?.supplier?.name}</td>
                    <td>
                      {formatQty(Number(r.qty), r.unit)}
                      {r.note ? <span className="block text-sm text-muted">{r.note}</span> : null}
                    </td>
                    <td>{price}</td>
                    <td>
                      {r.order_line_id ? (
                        <span className="text-muted">No</span>
                      ) : (
                        <InRackBox key={String(r.in_rack)} jobId={job.id} id={r.id} inRack={r.in_rack} label={r.product?.name ?? ""} disabled={!manage} />
                      )}
                    </td>
                    <td>
                      {order ? (
                        manage ? (
                          <Link href={`/orders/${order.id}`} className="underline">
                            {orderRef(order.id)}: {ORDER_STATUS[order.status]}
                          </Link>
                        ) : (
                          ORDER_STATUS[order.status]
                        )
                      ) : r.in_rack ? (
                        <span className="text-muted">Not needed</span>
                      ) : (
                        <span className="font-semibold">To order</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="card text-muted">
          {proof
            ? `Materials haven't been worked out yet.${manage ? " Press \"Work out materials\" below." : ""}`
            : "No proof yet. Make a proof and pick materials from your product list, then the app can work out what to order."}
        </p>
      )}
      {vs && vs.kind !== "neither" ? (
        <div className="card flex flex-col gap-1" aria-label="Materials quoted vs ordered">
          {vs.kind === "compare" ? (
            <>
              <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
                <dt>Materials in the quote</dt>
                <dd className="text-right">{money(vs.quotedMinor)}</dd>
                <dt>Ordered for this job</dt>
                <dd className="text-right">{money(vs.orderedMinor)}</dd>
              </dl>
              <p className="flex items-center gap-1.5 font-semibold">
                {differenceText(vs.diffMinor, money)}
                <HelpTip label="quoted vs ordered">
                  Compares the quote&apos;s materials at cost (ex tax, before markup) with this job&apos;s lines on supplier orders, at the prices saved on
                  those orders. Includes orders not sent yet. Items already in the rack aren&apos;t counted, so the order can come in under the quote.
                </HelpTip>
              </p>
            </>
          ) : vs.kind === "nothing-ordered" ? (
            <p>
              Materials in the quote: {money(vs.quotedMinor)}. <span className="text-muted">Nothing ordered for this job yet.</span>
            </p>
          ) : (
            <p className="text-muted">Add a quote to compare its material cost with what&apos;s been ordered.</p>
          )}
          {vs.kind !== "no-quote" && compare?.incomplete ? (
            <p className="text-sm text-muted">Some quote lines couldn&apos;t be priced, so the quote figure may be low.</p>
          ) : null}
        </div>
      ) : null}
      {manage && proof ? <MaterialsButtons jobId={job.id} hasList={list.length > 0} toOrder={toOrder} /> : null}
    </section>
  );
}

/** The quote's material cost at today's buy prices (same as the Quote section). Null quotedMinor when there's no priced quote. */
async function quoteMaterialCost(supabase: Awaited<ReturnType<typeof createClient>>, job: { id: string; shop_id: string }) {
  const [{ data: quote, error }, { data: shop }, { data: productRows }] = await Promise.all([
    supabase
      .from("quotes")
      .select("labour_rate_minor, markup_pct, tax_rate, quote_lines(sign_type, width_mm, height_mm, qty, product_id, vinyl_m2, vinyl_product_id, labour_hours)")
      .eq("job_id", job.id)
      .maybeSingle(),
    supabase.from("shops").select("kerf_mm").eq("id", job.shop_id).maybeSingle(),
    supabase.from("products").select(PRICED_PRODUCT_COLUMNS).eq("shop_id", job.shop_id),
  ]);
  // If a lookup fails, show nothing rather than a wrong figure.
  if (error || !shop || !productRows) return null;
  const priced = quote && priceQuote(quote, productRows.map(toPricedProduct), { kerfMm: Number(shop.kerf_mm) });
  return { quotedMinor: priced ? priced.totals.materialCostMinor : null, incomplete: !!priced?.notes.length };
}
