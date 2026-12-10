import type { Metadata } from "next";
import Link from "next/link";
import { HelpTip, HintBar } from "@/components/help";
import { notFound, redirect } from "next/navigation";
import { formatMoney } from "@/lib/calc/money";
import { requireShop } from "@/lib/data/session";
import { emailConfigured } from "@/lib/email/send";
import { formatQty } from "@/lib/materials/format";
import { mailtoLink, orderRef, supplierOrderEmail } from "@/lib/materials/order-email";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { markReceived } from "../actions";
import { LineQtyForm, NotesForm, RemoveLineButton, SendButtons } from "./order-controls";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: PageProps<"/orders/[id]">) {
  const { id } = await params;
  const { active } = await requireShop();
  if (!can.manageMaterials(active.role)) redirect("/jobs");
  const supabase = await createClient();
  const { data: order } = await supabase
    .from("material_orders")
    .select(
      "*, supplier:suppliers(*), material_order_lines(id, qty, unit, unit_price_minor, line_total_minor, product:products(name, supplier_code, colour_name, colour_code), job_materials(job:jobs(id, job_number, title)))",
    )
    .eq("id", id)
    .maybeSingle();
  if (!order || !order.supplier) notFound();

  const lines = [...order.material_order_lines].sort((a, b) => (a.product?.name ?? "").localeCompare(b.product?.name ?? ""));
  const draft = order.status === "draft";
  const ref = orderRef(order.id);
  const email = supplierOrderEmail({
    shopName: active.shop.name,
    shopAddress: active.shop.address,
    supplierName: order.supplier.name,
    orderRef: ref,
    notes: order.notes,
    lines: lines.map((l) => ({
      name: l.product?.name ?? "",
      code: l.product?.supplier_code ?? null,
      colour: l.product?.colour_name ?? null,
      qty: Number(l.qty),
      unit: l.unit,
    })),
  });
  const total = lines.reduce((t, l) => t + l.line_total_minor, 0);
  const money = (m: number) => formatMoney(m, active.shop.currency);
  const dateFmt = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Brisbane", dateStyle: "medium", timeStyle: "short" });
  const jobs = new Map<string, { id: string; job_number: string; title: string }>();
  for (const l of lines) for (const jm of l.job_materials) if (jm.job) jobs.set(jm.job.id, jm.job);

  return (
    <main className="page max-w-5xl">
      <Link href="/orders" className="text-accent underline">
        ← Orders
      </Link>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="page-title">
          {order.supplier.name} <span className="text-muted">{ref}</span>
        </h1>
        <p className="font-semibold">
          {draft
            ? "Not sent yet"
            : order.status === "sent"
              ? `Sent by ${order.sent_via} ${order.sent_at ? dateFmt.format(new Date(order.sent_at)) : ""}`
              : `Arrived ${order.received_at ? dateFmt.format(new Date(order.received_at)) : ""}`}
        </p>
      </div>

      <HintBar
        id="order"
        next={
          draft
            ? "Check the quantities, send it, then mark it emailed or phoned."
            : order.status === "sent"
              ? "Press “It’s arrived” when it’s delivered."
              : undefined
        }
      >
        One order for this supplier. It goes To order → emailed or phoned → Arrived.
      </HintBar>

      <div className="card grid gap-3 sm:grid-cols-3">
        <div>
          <p className="text-sm text-muted">Phone</p>
          <a href={`tel:${order.supplier.phone.replace(/\s/g, "")}`} className="text-xl font-bold text-accent">
            {order.supplier.phone}
          </a>
        </div>
        <div>
          <p className="text-sm text-muted">Orders email</p>
          <p className="font-semibold break-all">{order.supplier.email}</p>
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            Order reference{" "}
            <HelpTip label="the order reference">Your order number. Quote it to the supplier when you phone or chase it.</HelpTip>
          </p>
          <p className="text-xl font-bold">{ref}</p>
        </div>
      </div>

      <section aria-labelledby="lines-h" className="flex flex-col gap-3">
        <h2 id="lines-h" className="font-heading text-xl font-bold">
          What to order
        </h2>
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Code</th>
                <th>Quantity</th>
                <th>Price</th>
                <th>Line total</th>
                {draft ? (
                  <th>
                    <span className="sr-only">Remove</span>
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.id}>
                  <td>
                    <span className="font-semibold">{l.product?.name}</span>
                    {l.product?.colour_name ? <span className="block text-sm text-muted">{l.product.colour_name}</span> : null}
                  </td>
                  <td>{l.product?.supplier_code}</td>
                  <td>
                    {draft ? (
                      <LineQtyForm orderId={order.id} lineId={l.id} qty={Number(l.qty)} unit={l.unit} label={l.product?.name ?? ""} />
                    ) : (
                      formatQty(Number(l.qty), l.unit)
                    )}
                  </td>
                  <td>{money(l.unit_price_minor)}</td>
                  <td>{money(l.line_total_minor)}</td>
                  {draft ? (
                    <td>
                      <RemoveLineButton orderId={order.id} lineId={l.id} label={l.product?.name ?? ""} />
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4} className="text-right font-semibold">
                  Estimate (ex tax, your saved prices)
                </td>
                <td className="font-bold">{money(total)}</td>
                {draft ? <td /> : null}
              </tr>
            </tfoot>
          </table>
        </div>
        {draft ? (
          <p className="text-sm text-muted">
            Change a quantity to order more or less, e.g. round up to a full roll. Quantities in m are metres off the roll.
          </p>
        ) : null}
        {jobs.size ? (
          <p className="text-sm text-muted">
            For jobs:{" "}
            {[...jobs.values()].map((j, i) => (
              <span key={j.id}>
                {i ? ", " : ""}
                <Link href={`/jobs/${j.id}`} className="underline">
                  {j.job_number} {j.title}
                </Link>
              </span>
            ))}
          </p>
        ) : null}
      </section>

      {draft ? (
        <>
          <NotesForm orderId={order.id} notes={order.notes} />
          <SendButtons
            orderId={order.id}
            canEmail={emailConfigured()}
            mailto={mailtoLink(order.supplier.email, email)}
            phone={order.supplier.phone}
          />
          <details className="card">
            <summary className="cursor-pointer font-semibold">See the email the supplier gets</summary>
            <p className="mt-3 text-sm text-muted">
              It lists what you need, not your prices: the supplier charges their current price, which may differ from your saved one.
            </p>
            <pre className="mt-3 whitespace-pre-wrap font-sans">{email.text}</pre>
          </details>
        </>
      ) : order.status === "sent" ? (
        <form action={markReceived.bind(null, order.id)}>
          <button type="submit" className="btn-primary">
            It&apos;s arrived
          </button>
        </form>
      ) : null}
    </main>
  );
}
