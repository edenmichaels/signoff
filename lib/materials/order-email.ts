import { escapeHtml, type Email } from "@/lib/approval/emails";
import { formatQty } from "./format";

export type OrderEmailInput = {
  shopName: string;
  shopAddress: string | null;
  supplierName: string;
  orderRef: string;
  notes: string | null;
  lines: { name: string; code: string | null; colour: string | null; qty: number; unit: string }[];
};

/** Short order reference people can read out over the phone. */
export function orderRef(id: string): string {
  return `PO-${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}

function lineText(l: OrderEmailInput["lines"][number]): string {
  const extra = [l.code ? `code ${l.code}` : null, l.colour].filter(Boolean).join(", ");
  return `${formatQty(l.qty, l.unit) || l.qty} x ${l.name}${extra ? ` (${extra})` : ""}`;
}

/** The order as an email to the supplier. Prices are left off: the supplier invoices at their price. */
export function supplierOrderEmail(o: OrderEmailInput): Email {
  const subject = `Order ${o.orderRef} from ${o.shopName}`;
  const lines = o.lines.map(lineText);
  const text = [
    `Hi ${o.supplierName},`,
    "",
    `Please supply the following for ${o.shopName} (order ${o.orderRef}):`,
    "",
    ...lines.map((l) => `- ${l}`),
    "",
    ...(o.notes ? [o.notes, ""] : []),
    ...(o.shopAddress ? [`Deliver to: ${o.shopAddress}`, ""] : []),
    "Please confirm by reply. Thanks,",
    o.shopName,
  ].join("\n");
  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#1c1917;font-size:16px;line-height:1.5">
<p>Hi ${escapeHtml(o.supplierName)},</p>
<p>Please supply the following for ${escapeHtml(o.shopName)} (order <strong>${escapeHtml(o.orderRef)}</strong>):</p>
<ul>${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</ul>
${o.notes ? `<p>${escapeHtml(o.notes)}</p>` : ""}
${o.shopAddress ? `<p>Deliver to: ${escapeHtml(o.shopAddress)}</p>` : ""}
<p>Please confirm by reply. Thanks,<br>${escapeHtml(o.shopName)}</p>
</body></html>`;
  return { subject, text, html };
}

/** A mailto: link so the order can go from the shop's own email app when app email isn't set up. */
export function mailtoLink(to: string, email: Email): string {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(email.subject)}&body=${encodeURIComponent(email.text)}`;
}
