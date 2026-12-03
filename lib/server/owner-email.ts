import { delhiveryTrackingUrl } from "@/lib/server/delhivery";
import { ShopError } from "@/lib/server/errors";
import { readState, updateState } from "@/lib/server/persist";
import type { Order } from "@/lib/types";

function recipients() {
  return (process.env.OWNER_NOTIFY_EMAILS || "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function mailConfigured() {
  return Boolean(process.env.GMAIL_SMTP_USER && process.env.GMAIL_SMTP_APP_PASSWORD && recipients().length);
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function rupees(value: number) {
  return `₹${value}`;
}

function siteAdminUrl() {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/$/, "");
  return site ? `${site}/admin` : "";
}

function trackingUrl(order: Order) {
  if (order.shipment?.trackingUrl) return order.shipment.trackingUrl;
  if (order.shipment?.awb && !order.shipment.mock) return delhiveryTrackingUrl(order.shipment.awb);
  return "";
}

function addressLines(order: Order) {
  const address = order.address;
  return [
    address?.fullName || "",
    address?.line1 || "",
    address?.line2 || "",
    [address?.city, address?.state, address?.pincode].filter(Boolean).join(", "),
    address?.country === "IN" ? "India" : address?.country || "",
    order.phone || address?.phone || "",
    order.email || address?.email || "",
  ].filter(Boolean);
}

function render(order: Order) {
  const lines = order.items.map(
    (item) => `${item.name} ${item.sizeLabel} × ${item.qty} — ${rupees(item.unitPriceInr * item.qty)}`,
  );
  const track = trackingUrl(order);
  const waybill = order.shipment?.awb && !order.shipment.mock ? order.shipment.awb : "";
  const shipmentText = waybill
    ? `Delhivery waybill: ${waybill}\nTrack: ${track || delhiveryTrackingUrl(waybill)}\nPrint shipping label: https://one.delhivery.com`
    : `Delhivery booking failed: ${order.shipment?.error || "No waybill yet."} Use Retry shipment in the atelier.`;
  const admin = siteAdminUrl();
  const text = [
    `PACKING LIST`,
    ...lines,
    ``,
    `Subtotal: ${rupees(order.subtotal)}`,
    `Discount${order.discountCode ? ` (${order.discountCode})` : ""}: ${rupees(order.discount)}`,
    `Shipping: ${rupees(order.shipping)}`,
    `Total paid: ${rupees(order.total)}`,
    ``,
    `Razorpay payment id: ${order.razorpayPaymentId || "—"}`,
    ``,
    `Buyer`,
    ...addressLines(order),
    ``,
    shipmentText,
    admin ? `\nOrder in the atelier: ${admin}` : "",
  ]
    .filter((line) => line !== undefined)
    .join("\n");

  const htmlLines = lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("");
  const addressHtml = addressLines(order).map((line) => `<div>${escapeHtml(line)}</div>`).join("");
  const shipmentHtml = waybill
    ? `<p>Delhivery waybill: ${escapeHtml(waybill)}<br><a href="${escapeHtml(track || delhiveryTrackingUrl(waybill))}">Track this parcel</a><br><a href="https://one.delhivery.com">Print shipping label</a></p>`
    : `<p>Delhivery booking failed: ${escapeHtml(order.shipment?.error || "No waybill yet.")} Use Retry shipment in the atelier.</p>`;
  const html = `<div>
<h2>PACKING LIST</h2>
<ul>${htmlLines}</ul>
<p>Subtotal: ${escapeHtml(rupees(order.subtotal))}<br>
Discount${order.discountCode ? ` (${escapeHtml(order.discountCode)})` : ""}: ${escapeHtml(rupees(order.discount))}<br>
Shipping: ${escapeHtml(rupees(order.shipping))}<br>
<strong>Total paid: ${escapeHtml(rupees(order.total))}</strong></p>
<p>Razorpay payment id: ${escapeHtml(order.razorpayPaymentId || "—")}</p>
<h3>Buyer</h3>
${addressHtml}
${shipmentHtml}
${admin ? `<p><a href="${escapeHtml(admin)}">Open this order in the atelier</a></p>` : ""}
</div>`;
  return { text, html };
}

async function deliver(order: Order) {
  const user = process.env.GMAIL_SMTP_USER || "";
  const pass = process.env.GMAIL_SMTP_APP_PASSWORD || "";
  const nodemailer = await import("nodemailer");
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
  });
  const body = render(order);
  await transport.sendMail({
    from: user,
    to: recipients(),
    subject: `New AURA order ${order.id} — ${rupees(order.total)}`,
    text: body.text,
    html: body.html,
  });
}

async function clearNotice(orderId: string) {
  await updateState((draft) => {
    const current = draft.orders.find((order) => order.id === orderId);
    if (current) delete current.ownerNotifiedAt;
  });
}

export async function notifyOwnerOfOrder(order: Order, options?: { force?: boolean }) {
  if (order.paymentStatus !== "paid") return { sent: false as const, reason: "Order is not paid." };
  const latest = (await readState()).orders.find((entry) => entry.id === order.id) ?? order;
  if (!options?.force && latest.ownerNotifiedAt) return { sent: false as const, reason: "Already sent." };
  if (!mailConfigured()) {
    console.error("Owner order email skipped. Set GMAIL_SMTP_USER, GMAIL_SMTP_APP_PASSWORD, and OWNER_NOTIFY_EMAILS.");
    return { sent: false as const, reason: "Email is not configured." };
  }

  let claimed = false;
  if (!options?.force) {
    await updateState((draft) => {
      const current = draft.orders.find((entry) => entry.id === order.id);
      if (!current || current.ownerNotifiedAt) return;
      current.ownerNotifiedAt = new Date().toISOString();
      claimed = true;
    });
    if (!claimed) return { sent: false as const, reason: "Already sent." };
  }

  try {
    await deliver({ ...latest, shipment: order.shipment ?? latest.shipment, razorpayPaymentId: order.razorpayPaymentId || latest.razorpayPaymentId });
    if (options?.force) {
      await updateState((draft) => {
        const current = draft.orders.find((entry) => entry.id === order.id);
        if (current) current.ownerNotifiedAt = new Date().toISOString();
      });
    }
    return { sent: true as const };
  } catch (error) {
    console.error("Owner order email failed.", error instanceof Error ? error.message : "send failed");
    if (claimed) await clearNotice(order.id).catch(() => undefined);
    if (options?.force) throw new ShopError("The order email could not be sent.");
    return { sent: false as const, reason: "Send failed." };
  }
}
