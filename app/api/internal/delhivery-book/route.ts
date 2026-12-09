import { bookShipment } from "@/lib/server/delhivery";
import { fromError, json } from "@/lib/server/http";
import { updateState } from "@/lib/server/persist";
import type { Order } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * One-shot atelier helper to manifest a Surface Delhivery shipment.
 * Requires BOOKING_KEY. Remove after the booking is done.
 */
export async function POST(request: Request) {
  try {
    const expected = process.env.BOOKING_KEY?.trim();
    const auth = request.headers.get("authorization") || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
    if (!expected || !token || token !== expected) {
      return json({ error: "Unauthorized." }, 401);
    }

    const body = (await request.json().catch(() => ({}))) as {
      orderId?: string;
      markPaid?: boolean;
    };
    const orderId = (body.orderId || "AURA-261209-W8SXA").trim();
    const now = new Date().toISOString();

    const order: Order = {
      id: orderId,
      email: "nehha.rathor@yahoo.com",
      phone: "8800395454",
      address: {
        fullName: "Neha Rathore",
        phone: "8800395454",
        email: "nehha.rathor@yahoo.com",
        line1: "Oak 002, Shipra Srishti",
        line2: "Ahinsa Khand 1, Indrapuram",
        city: "Ghaziabad",
        state: "Uttar Pradesh",
        pincode: "201014",
        country: "IN",
      },
      items: [
        {
          productId: "aura-still",
          slug: "aura-still",
          name: "AURA STILL",
          sizeId: "10ml",
          sizeLabel: "10 ml",
          sku: "AURA-STILL-10",
          qty: 1,
          unitPriceInr: 169,
          priceIsPlaceholder: false,
        },
        {
          productId: "aura-zest",
          slug: "aura-zest",
          name: "AURA ZEST",
          sizeId: "10ml",
          sizeLabel: "10 ml",
          sku: "AURA-ZEST-10",
          qty: 1,
          unitPriceInr: 119,
          priceIsPlaceholder: false,
        },
        {
          productId: "aura-bloom",
          slug: "aura-bloom",
          name: "AURA BLOOM",
          sizeId: "10ml",
          sizeLabel: "10 ml",
          sku: "AURA-BLOOM-10",
          qty: 1,
          unitPriceInr: 99,
          priceIsPlaceholder: false,
        },
      ],
      subtotal: 387,
      discount: 30,
      discountCode: "ATELIER",
      shipping: 43,
      shippingMode: "Surface",
      total: 400,
      paymentStatus: "paid",
      paymentMethod: "razorpay",
      fulfilmentStatus: "processing",
      timeline: [{ key: "placed", label: "Awaiting dispatch", at: now }],
      createdAt: now,
      updatedAt: now,
    };

    const shipment = await bookShipment(order);
    order.shipment = shipment;
    order.updatedAt = new Date().toISOString();
    if (shipment.awb) {
      order.fulfilmentStatus = "dispatched";
      order.timeline.push({
        key: "dispatched",
        label: "Dispatched",
        at: order.updatedAt,
        note: `AWB ${shipment.awb}`,
      });
    }

    await updateState((draft) => {
      const index = draft.orders.findIndex((entry) => entry.id === orderId);
      if (index >= 0) {
        const current = draft.orders[index];
        if (body.markPaid !== false) current.paymentStatus = "paid";
        current.shippingMode = "Surface";
        current.shipping = order.shipping;
        current.total = order.total;
        current.items = order.items;
        current.address = order.address;
        current.phone = order.phone;
        current.email = order.email;
        current.shipment = shipment;
        current.fulfilmentStatus = order.fulfilmentStatus;
        current.updatedAt = order.updatedAt;
        if (shipment.awb && !current.timeline.some((event) => event.key === "dispatched")) {
          current.timeline.push({
            key: "dispatched",
            label: "Dispatched",
            at: order.updatedAt,
            note: `AWB ${shipment.awb}`,
          });
        }
      } else {
        draft.orders.unshift(order);
      }
    });

    return json({
      orderId,
      shippingMode: "Surface",
      shippingInr: 43,
      shipment,
      trackingUrl: shipment.trackingUrl,
    });
  } catch (error) {
    return fromError(error);
  }
}
