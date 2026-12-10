import Link from "next/link";
import { HelpTip } from "@/components/help";
import { formatMoney } from "@/lib/calc/money";
import { materialWarnings, type WarningProduct } from "@/lib/calc/warnings";
import { formatQty } from "@/lib/materials/format";
import { orderRef } from "@/lib/materials/order-email";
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
  job: { id: string; is_outdoor: boolean; is_curved: boolean };
  role: Role;
  currency: string;
}) {
  if (!can.seeMaterials(role)) return null;
  const manage = can.manageMaterials(role);
  const supabase = await createClient();
  const [{ data: rows }, { data: proofs }] = await Promise.all([
    supabase
      .from("job_materials")
      .select(
        "id, qty, unit, note, in_rack, order_line_id, product:products(name, colour_code, price_minor, price_unit, supplier:suppliers(name)), order_line:material_order_lines(order:material_orders(id, status))",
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
        <div role="note" aria-label="Material warnings" className="rounded-lg border-2 border-amber-500 bg-amber-50 p-3">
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
      {manage && proof ? <MaterialsButtons jobId={job.id} hasList={list.length > 0} toOrder={toOrder} /> : null}
    </section>
  );
}
