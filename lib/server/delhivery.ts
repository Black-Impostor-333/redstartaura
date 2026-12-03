import { isIndianMobile, normalizePhone, parcelWeightKg } from "@/lib/india";
import { PREVIEW_SHIPPING_INR } from "@/lib/pricing";
import { ShopError } from "@/lib/server/errors";
import type { Order, ShipmentInfo } from "@/lib/types";

const FALLBACK_SHIPPING_INR = PREVIEW_SHIPPING_INR;

export function delhiveryBaseUrl() {
  return (process.env.DELHIVERY_BASE_URL || "https://track.delhivery.com").replace(/\/$/, "");
}

export function delhiveryPickupName() {
  return process.env.DELHIVERY_PICKUP_LOCATION || "REDSTART AURA B2C";
}

export function delhiveryPickupPincode() {
  return process.env.DELHIVERY_PICKUP_PINCODE || "201002";
}

export function delhiveryTrackingUrl(waybill: string) {
  return `https://www.delhivery.com/track/package/${encodeURIComponent(waybill)}`;
}

export function chargeableGrams(units: number) {
  return Math.round(parcelWeightKg(units) * 1000);
}

function token() {
  const value = process.env.DELHIVERY_API_TOKEN?.trim();
  if (!value) throw new ShopError("Delhivery is not configured.", 500);
  return value;
}

function errorText(body: unknown) {
  if (!body || typeof body !== "object") return "";
  const record = body as Record<string, unknown>;
  const parts: string[] = [];
  if (typeof record.rmk === "string" && record.rmk.trim()) parts.push(record.rmk.trim());
  if (typeof record.message === "string" && record.message.trim()) parts.push(record.message.trim());
  const packages = Array.isArray(record.packages) ? record.packages : [];
  const first = packages[0];
  if (first && typeof first === "object") {
    const remarks = (first as Record<string, unknown>).remarks;
    if (typeof remarks === "string" && remarks.trim()) parts.push(remarks.trim());
    if (Array.isArray(remarks)) {
      for (const remark of remarks) {
        if (typeof remark === "string" && remark.trim()) parts.push(remark.trim());
      }
    }
  }
  return [...new Set(parts)].join(" ");
}

async function delhivery(path: string, init?: RequestInit) {
  const response = await fetch(`${delhiveryBaseUrl()}${path}`, {
    ...init,
    headers: {
      Authorization: `Token ${token()}`,
      Accept: "application/json",
      ...(init?.headers ?? {}),
    },
    signal: AbortSignal.timeout(15000),
  });
  const text = await response.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { rmk: text.slice(0, 180) };
  }
  if (!response.ok) {
    const status = response.status >= 500 ? 502 : response.status;
    throw new ShopError(errorText(body) || `Delhivery returned ${response.status}.`, status);
  }
  return body;
}

export async function liveServiceability(pincode: string, units: number) {
  const body = await delhivery(`/c/api/pin-codes/json/?filter_codes=${encodeURIComponent(pincode)}`);
  const codes = body && typeof body === "object" ? (body as { delivery_codes?: unknown }).delivery_codes : undefined;
  if (!Array.isArray(codes) || codes.length === 0) {
    throw new ShopError("Sorry, we don't deliver to this pincode yet.", 400);
  }
  const grams = chargeableGrams(units);
  const params = new URLSearchParams({
    md: "S",
    ss: "Delivered",
    d_pin: pincode,
    o_pin: delhiveryPickupPincode(),
    cgm: String(grams),
    pt: "Pre-paid",
  });
  const priced = await delhivery(`/api/kinko/v1/invoice/charges/.json?${params.toString()}`);
  const row = Array.isArray(priced) ? priced[0] : priced;
  const amount = row && typeof row === "object" ? (row as { total_amount?: unknown }).total_amount : undefined;
  const numeric = typeof amount === "number" ? amount : typeof amount === "string" ? Number(amount) : NaN;
  if (!Number.isFinite(numeric)) throw new ShopError("Delhivery did not return a shipping rate.", 502);
  return {
    rate: Math.max(0, Math.ceil(numeric)),
    etaDays: 5,
    courier: "Delhivery",
  };
}

export function fallbackQuote() {
  return { rate: FALLBACK_SHIPPING_INR, etaDays: 5, courier: "Delhivery" };
}

export async function bookShipment(order: Order): Promise<ShipmentInfo> {
  const address = order.address;
  const phone = normalizePhone(address?.phone || order.phone || "");
  const missing = [
    ["name", address?.fullName],
    ["phone", isIndianMobile(phone) ? phone : ""],
    ["address", address?.line1],
    ["city", address?.city],
    ["state", address?.state],
    ["pincode", address?.pincode],
  ].filter(([, value]) => !value || !String(value).trim());
  if (missing.length) {
    throw new ShopError(`The delivery address on this order is incomplete (${missing.map(([label]) => label).join(", ")}).`);
  }
  const quantity = order.items.reduce((sum, item) => sum + item.qty, 0);
  const payload = {
    shipments: [
      {
        name: address.fullName.trim(),
        add: [address.line1, address.line2].filter(Boolean).join(", "),
        pin: address.pincode,
        city: address.city,
        state: address.state,
        country: "India",
        phone,
        order: order.id,
        payment_mode: "Prepaid",
        products_desc: order.items.map((item) => `${item.name} ${item.sizeLabel} × ${item.qty}`).join(", ").slice(0, 200),
        total_amount: order.total,
        quantity,
        weight: chargeableGrams(quantity),
        shipping_mode: "Surface",
      },
    ],
    pickup_location: { name: delhiveryPickupName() },
  };
  const created = await delhivery("/api/cmu/create.json", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ format: "json", data: JSON.stringify(payload) }).toString(),
  });
  const record = created && typeof created === "object" ? (created as Record<string, unknown>) : {};
  const packages = Array.isArray(record.packages) ? record.packages : [];
  const first = packages[0] && typeof packages[0] === "object" ? (packages[0] as Record<string, unknown>) : {};
  const waybill = typeof first.waybill === "string" ? first.waybill.trim() : "";
  const status = typeof first.status === "string" ? first.status : record.success === true ? "Success" : "Failed";
  const info: ShipmentInfo = {
    mock: false,
    awb: waybill || undefined,
    orderId: order.id,
    courier: "Delhivery",
    status: waybill ? status || "Manifested" : "Booking failed",
    trackingUrl: waybill ? delhiveryTrackingUrl(waybill) : undefined,
    activities: [{ at: new Date().toISOString(), status: waybill ? "Handed to Delhivery" : "Delhivery did not return a waybill", location: "AURA atelier" }],
  };
  const failed = !waybill || status.toLowerCase() === "fail" || status.toLowerCase() === "failed";
  if (failed) {
    info.error = errorText(created) || "Delhivery could not create this shipment.";
    info.status = "Booking failed";
    if (!waybill) {
      info.awb = undefined;
      info.trackingUrl = undefined;
    }
  }
  return info;
}

export function mockServiceability(pincode: string): { rate: number; etaDays: number; courier: string } {
  const blocked = new Set(["111111", "999999", "123456"]);
  if (blocked.has(pincode)) throw new ShopError("This pincode is outside the preview courier network.", 400);
  const metro = ["11", "12", "40", "56", "60", "70", "80"];
  return {
    rate: FALLBACK_SHIPPING_INR,
    etaDays: metro.some((prefix) => pincode.startsWith(prefix)) ? 3 : 5,
    courier: "AURA Dispatch (preview)",
  };
}

export function mockShipment(order: Order): ShipmentInfo {
  const awb = `PV${order.id.replace(/\W/g, "").slice(-8)}`;
  return {
    mock: true,
    awb,
    orderId: `preview-${order.id}`,
    shipmentId: `preview-${order.id}`,
    courier: "AURA Dispatch (preview)",
    status: "Processing",
    activities: [{ at: order.createdAt, status: "Shipment reserved in preview", location: "AURA atelier" }],
  };
}
