"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { lineTotalMinor } from "@/lib/calc/orders";
import { friendlyDbError } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { sendEmail } from "@/lib/email/send";
import { optionalText } from "@/lib/forms";
import { orderRef, supplierOrderEmail } from "@/lib/materials/order-email";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

async function officeContext() {
  const user = await requireShop();
  if (!can.manageMaterials(user.active.role)) throw new Error("Only the owner or office can manage orders.");
  return { user, shopId: user.active.shop.id, supabase: await createClient() };
}

function refresh(orderId?: string) {
  revalidatePath("/orders");
  if (orderId) revalidatePath(`/orders/${orderId}`);
  revalidatePath("/jobs/[id]", "page");
}

const qtySchema = z.coerce
  .number({ error: "Enter a number." })
  .gt(0, { error: "Must be more than 0. Use Remove to take it off." })
  .max(100000, { error: "That's a lot. Check the number." });

export async function changeLineQty(orderId: string, lineId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const raw = String(form.get("qty") ?? "");
  const parsed = qtySchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message, values: { qty: raw } };
  const { supabase } = await officeContext();
  const qty = Math.round(parsed.data * 1000) / 1000;
  const { data: line } = await supabase.from("material_order_lines").select("unit_price_minor").eq("id", lineId).maybeSingle();
  if (!line) return { ok: false, message: "That line has gone." };
  const { error } = await supabase
    .from("material_order_lines")
    .update({ qty, line_total_minor: lineTotalMinor(qty, line.unit_price_minor) })
    .eq("id", lineId);
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  refresh(orderId);
  return { ok: true, message: "Saved." };
}

export async function removeLine(orderId: string, lineId: string): Promise<void> {
  const { supabase } = await officeContext();
  await supabase.from("material_order_lines").delete().eq("id", lineId);
  const { count } = await supabase
    .from("material_order_lines")
    .select("id", { count: "exact", head: true })
    .eq("order_id", orderId);
  refresh(orderId);
  if (count === 0) {
    // An empty draft order is removed, so go back to the orders list instead of a missing page.
    await supabase.from("material_orders").delete().eq("id", orderId).eq("status", "draft");
    redirect("/orders");
  }
}

export async function saveOrderNotes(orderId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const parsed = optionalText(1000).safeParse(form.get("notes") ?? "");
  if (!parsed.success) {
    return { ok: false, message: "That note is too long. Keep it under 1,000 characters.", values: { notes: String(form.get("notes") ?? "") } };
  }
  const { supabase } = await officeContext();
  const { error } = await supabase.from("material_orders").update({ notes: parsed.data }).eq("id", orderId);
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  refresh(orderId);
  return { ok: true, message: "Notes saved." };
}

export type OrderActionResult = { ok: boolean; message: string };

export async function markSent(orderId: string, via: "email" | "phone"): Promise<OrderActionResult> {
  const { supabase } = await officeContext();
  const { error } = await supabase
    .from("material_orders")
    .update({ status: "sent", sent_via: via, sent_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("status", "draft");
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  refresh(orderId);
  return { ok: true, message: via === "phone" ? "Marked as phoned through." : "Marked as sent." };
}

/** Emails the order to the supplier, with a copy to the person sending it, then marks it sent. */
export async function emailOrder(orderId: string): Promise<OrderActionResult> {
  const { user, supabase } = await officeContext();
  const { data: order } = await supabase
    .from("material_orders")
    .select("id, status, notes, supplier:suppliers(name, email), material_order_lines(qty, unit, product:products(name, supplier_code, colour_name))")
    .eq("id", orderId)
    .maybeSingle();
  if (!order || !order.supplier) return { ok: false, message: "Order not found." };
  if (order.status !== "draft") return { ok: false, message: "This order has already been sent." };
  if (order.material_order_lines.length === 0) return { ok: false, message: "This order is empty." };
  const email = supplierOrderEmail({
    shopName: user.active.shop.name,
    shopAddress: user.active.shop.address,
    supplierName: order.supplier.name,
    orderRef: orderRef(order.id),
    notes: order.notes,
    lines: order.material_order_lines.map((l) => ({
      name: l.product?.name ?? "",
      code: l.product?.supplier_code ?? null,
      colour: l.product?.colour_name ?? null,
      qty: Number(l.qty),
      unit: l.unit,
    })),
  });
  const result = await sendEmail(order.supplier.email, email, user.email || null);
  if (!result.sent) return { ok: false, message: `${result.reason} Use "Open in my email app" instead.` };
  if (user.email) await sendEmail(user.email, { ...email, subject: `Copy: ${email.subject}` });
  return markSent(orderId, "email");
}

export async function markReceived(orderId: string): Promise<void> {
  const { supabase } = await officeContext();
  await supabase
    .from("material_orders")
    .update({ status: "received", received_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("status", "sent");
  refresh(orderId);
}
