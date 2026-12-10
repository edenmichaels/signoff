import type { Metadata } from "next";
import Link from "next/link";
import { HelpTip, HintBar } from "@/components/help";
import { EmptyBox } from "@/components/illustrations";
import { redirect } from "next/navigation";
import { formatMoney } from "@/lib/calc/money";
import { requireShop } from "@/lib/data/session";
import { orderRef } from "@/lib/materials/order-email";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Orders" };

const SECTIONS = [
  {
    status: "draft",
    title: "To order",
    tip: "Collecting materials from jobs. Not sent to the supplier yet. Open one to check it and send it.",
    empty: "Nothing to order. On a job, press “Work out materials”, then add them to orders.",
  },
  {
    status: "sent",
    title: "Ordered, waiting to arrive",
    tip: "You emailed or phoned it through. Open it and press “It’s arrived” when it’s delivered.",
    empty: "Nothing on the way. Orders move here once you mark them emailed or phoned through.",
  },
  {
    status: "received",
    title: "Arrived (latest 20)",
    tip: "Delivered. The jobs show these materials as arrived.",
    empty: "Nothing has arrived yet. Open an order and press “It’s arrived” when it’s delivered.",
  },
] as const;

export default async function OrdersPage() {
  const { active } = await requireShop();
  if (!can.manageMaterials(active.role)) redirect("/jobs");
  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("material_orders")
    .select("id, status, created_at, sent_at, sent_via, received_at, supplier:suppliers(name, phone), material_order_lines(line_total_minor)")
    .eq("shop_id", active.shop.id)
    .order("created_at", { ascending: false })
    .limit(200);
  const dateFmt = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Brisbane", day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <main className="page">
      <h1 className="page-title">Orders</h1>
      <HintBar id="orders" next="Open an order to check it and send it.">
        Materials to buy, one order per supplier. Materials from different jobs share an order until you send it. Each order goes To
        order → emailed or phoned → Arrived.
      </HintBar>
      {SECTIONS.map((s) => {
        const list = (orders ?? []).filter((o) => o.status === s.status).slice(0, s.status === "received" ? 20 : undefined);
        return (
          <section key={s.status} aria-labelledby={`${s.status}-h`} className="flex flex-col gap-3">
            <div className="flex items-center gap-1.5">
              <h2 id={`${s.status}-h`} className="font-heading text-xl font-bold">
                {s.title}
              </h2>
              <HelpTip label={`“${s.title}”`}>{s.tip}</HelpTip>
            </div>
            {list.length ? (
              <div className="card overflow-x-auto p-0">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Supplier</th>
                      <th>Order</th>
                      <th>Lines</th>
                      <th>Estimate (ex tax)</th>
                      <th>{s.status === "draft" ? "Started" : s.status === "sent" ? "Sent" : "Arrived"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((o) => (
                      <tr key={o.id}>
                        <td>
                          <Link href={`/orders/${o.id}`} className="font-semibold text-accent underline-offset-2 hover:underline">
                            {o.supplier?.name}
                          </Link>
                        </td>
                        <td>{orderRef(o.id)}</td>
                        <td>{o.material_order_lines.length}</td>
                        <td>{formatMoney(o.material_order_lines.reduce((t, l) => t + l.line_total_minor, 0), active.shop.currency)}</td>
                        <td>
                          {dateFmt.format(new Date((s.status === "draft" ? o.created_at : s.status === "sent" ? o.sent_at : o.received_at) ?? o.created_at))}
                          {s.status === "sent" && o.sent_via ? <span className="text-muted"> by {o.sent_via}</span> : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="card text-center">
                {s.status === "draft" ? <EmptyBox className="mb-2" /> : null}
                <p className="text-muted">{s.empty}</p>
              </div>
            )}
          </section>
        );
      })}
    </main>
  );
}
