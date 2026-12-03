import { parcelWeightKg } from "@/lib/india";
import { PREVIEW_SHIPPING_INR } from "@/lib/pricing";
import { ShopError } from "@/lib/server/errors";
import type { Order, Serviceability, ShipmentInfo, TrackingActivity } from "@/lib/types";

function shiprocketConfigured() {
  return Boolean(process.env.SHIPROCKET_TOKEN || (process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD));
}

const ROOT = "https://apiv2.shiprocket.in/v1/external";

let cached: { token: string; exp: number } | null = null;

function messageOf(body: unknown) {
  if (!body || typeof body !== "object") return "";
  const record = body as Record<string, unknown>;
  const parts: string[] = [];
  if (typeof record.message === "string" && record.message.trim()) parts.push(record.message.trim());
  if (typeof record.error === "string" && record.error.trim()) parts.push(record.error.trim());
  const errors = record.errors;
  if (errors && typeof errors === "object") {
    for (const value of Object.values(errors as Record<string, unknown>)) {
      if (typeof value === "string" && value.trim()) parts.push(value.trim());
      if (Array.isArray(value)) {
        for (const entry of value) {
          if (typeof entry === "string" && entry.trim()) parts.push(entry.trim());
        }
      }
    }
  }
  return [...new Set(parts)].join(" ");
}

function findValue(source: unknown, key: string): string | undefined {
  if (!source || typeof source !== "object") return undefined;
  if (Array.isArray(source)) {
    for (const entry of source) {
      const found = findValue(entry, key);
      if (found) return found;
    }
    return undefined;
  }
  const record = source as Record<string, unknown>;
  const value = record[key];
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  for (const entry of Object.values(record)) {
    const found = findValue(entry, key);
    if (found) return found;
  }
  return undefined;
}

function findArray(source: unknown, key: string): Record<string, unknown>[] {
  if (!source || typeof source !== "object") return [];
  if (Array.isArray(source)) {
    for (const entry of source) {
      const found = findArray(entry, key);
      if (found.length) return found;
    }
    return [];
  }
  const record = source as Record<string, unknown>;
  const value = record[key];
  if (Array.isArray(value)) return value.filter((entry) => entry && typeof entry === "object") as Record<string, unknown>[];
  for (const entry of Object.values(record)) {
    const found = findArray(entry, key);
    if (found.length) return found;
  }
  return [];
}

async function login() {
  if (process.env.SHIPROCKET_TOKEN) return process.env.SHIPROCKET_TOKEN;
  if (cached && cached.exp > Date.now()) return cached.token;
  const response = await fetch(`${ROOT}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.SHIPROCKET_EMAIL,
      password: process.env.SHIPROCKET_PASSWORD,
    }),
    signal: AbortSignal.timeout(15000),
  });
  const body = (await response.json().catch(() => null)) as { token?: string } | null;
  if (!response.ok || !body?.token) {
    throw new ShopError(messageOf(body) || "Shiprocket login failed. Check the API email and password.", 502);
  }
  cached = { token: body.token, exp: Date.now() + 8 * 24 * 60 * 60 * 1000 };
  return body.token;
}

async function shiprocket(path: string, init?: RequestInit, retry = true): Promise<unknown> {
  const token = await login();
  const response = await fetch(`${ROOT}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
    signal: AbortSignal.timeout(15000),
  });
  if (response.status === 401 && retry && !process.env.SHIPROCKET_TOKEN) {
    cached = null;
    return shiprocket(path, init, false);
  }
  const text = await response.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { message: text.slice(0, 180) };
  }
  if (!response.ok) throw new ShopError(messageOf(body) || `Shiprocket returned ${response.status}.`, 502);
  return body;
}

function numberOf(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

export async function liveServiceability(pincode: string, units: number): Promise<{ rate: number; etaDays: number; courier: string }> {
  if (!shiprocketConfigured()) throw new ShopError("Shiprocket is not configured.", 500);
  const pickup = process.env.SHIPROCKET_PICKUP_PINCODE || "110001";
  const params = new URLSearchParams({
    pickup_postcode: pickup,
    delivery_postcode: pincode,
    weight: String(parcelWeightKg(units)),
    cod: "0",
  });
  const body = await shiprocket(`/courier/serviceability/?${params.toString()}`);
  const companies = findArray(body, "available_courier_companies");
  if (!companies.length) {
    throw new ShopError("No courier serves this pincode from the pickup location.", 400);
  }
  let best = companies[0];
  let bestRate = Number.POSITIVE_INFINITY;
  for (const company of companies) {
    const rate = numberOf(company, ["freight_charge", "rate", "shipping_rate"]) ?? Number.POSITIVE_INFINITY;
    if (rate < bestRate) {
      best = company;
      bestRate = rate;
    }
  }
  const eta = numberOf(best, ["estimated_delivery_days", "etd_hours"]);
  const etaDays = eta && eta > 20 ? Math.max(1, Math.round(eta / 24)) : Math.max(1, Math.round(eta || 5));
  return {
    rate: Math.max(0, Math.round(bestRate === Number.POSITIVE_INFINITY ? 0 : bestRate)),
    etaDays,
    courier: typeof best.courier_name === "string" ? best.courier_name : "Shiprocket",
  };
}

export async function bookShipment(order: Order): Promise<ShipmentInfo> {
  const address = order.address;
  const missing = [
    ["name", address?.fullName],
    ["phone", address?.phone],
    ["address", address?.line1],
    ["city", address?.city],
    ["state", address?.state],
    ["pincode", address?.pincode],
    ["email", order.email || address?.email],
  ].filter(([, value]) => !value || !String(value).trim());
  if (missing.length) {
    throw new ShopError(`The delivery address on this order is incomplete (${missing.map(([label]) => label).join(", ")}).`);
  }
  const names = address.fullName.trim().split(/\s+/);
  const first = names[0] || "AURA";
  const last = names.slice(1).join(" ") || "Customer";
  const phone = address.phone.replace(/\D/g, "").slice(-10);
  const email = (order.email || address.email).trim();
  const units = order.items.reduce((sum, item) => sum + item.qty, 0);
  const created = new Date(order.createdAt);
  const stamp = Number.isNaN(created.getTime())
    ? order.createdAt
    : `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, "0")}-${String(created.getDate()).padStart(2, "0")} ${String(created.getHours()).padStart(2, "0")}:${String(created.getMinutes()).padStart(2, "0")}`;

  const createdBody = await shiprocket("/orders/create/adhoc", {
    method: "POST",
    body: JSON.stringify({
      order_id: order.id,
      order_date: stamp,
      pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION || "Primary",
      billing_customer_name: first,
      billing_last_name: last,
      billing_address: address.line1,
      billing_address_2: address.line2 || "",
      billing_city: address.city,
      billing_pincode: address.pincode,
      billing_state: address.state,
      billing_country: "India",
      billing_email: email,
      billing_phone: phone,
      shipping_is_billing: true,
      shipping_customer_name: first,
      shipping_last_name: last,
      shipping_address: address.line1,
      shipping_address_2: address.line2 || "",
      shipping_city: address.city,
      shipping_pincode: address.pincode,
      shipping_state: address.state,
      shipping_country: "India",
      shipping_email: email,
      shipping_phone: phone,
      order_items: order.items.map((item) => ({
        name: `${item.name} ${item.sizeLabel}`,
        sku: item.sku,
        units: item.qty,
        selling_price: item.unitPriceInr,
        discount: 0,
        tax: 0,
        hsn: 33030090,
      })),
      payment_method: "Prepaid",
      shipping_charges: order.shipping,
      giftwrap_charges: 0,
      transaction_charges: 0,
      total_discount: order.discount,
      sub_total: order.subtotal - order.discount,
      length: 12,
      breadth: 8,
      height: 5,
      weight: parcelWeightKg(units),
    }),
  });

  const shipmentId = findValue(createdBody, "shipment_id");
  const shiprocketOrderId = findValue(createdBody, "order_id");
  const info: ShipmentInfo = {
    mock: false,
    orderId: shiprocketOrderId,
    shipmentId,
    status: "Booked",
    activities: [{ at: new Date().toISOString(), status: "Order sent to Shiprocket", location: "AURA atelier" }],
  };

  if (!shipmentId) {
    info.error = "Shiprocket created the order without a shipment id.";
    return info;
  }

  try {
    const assigned = await shiprocket("/courier/assign/awb", {
      method: "POST",
      body: JSON.stringify({ shipment_id: shipmentId }),
    });
    info.awb = findValue(assigned, "awb_code");
    info.courier = findValue(assigned, "courier_name") || info.courier;
    if (info.awb) {
      info.status = "AWB assigned";
      info.trackingUrl = `https://shiprocket.co/tracking/${info.awb}`;
      info.activities.push({ at: new Date().toISOString(), status: "AWB assigned", location: info.courier });
    } else {
      info.error = messageOf(assigned) || "AWB was not assigned yet.";
    }
  } catch (error) {
    info.error = error instanceof Error ? error.message : "AWB could not be assigned.";
  }
  return info;
}

export async function trackShipment(awb: string): Promise<{ status: string; courier?: string; activities: TrackingActivity[] }> {
  const body = await shiprocket(`/courier/track/awb/${encodeURIComponent(awb)}`);
  const tracks = findArray(body, "shipment_track");
  const activitiesRaw = findArray(body, "shipment_track_activities");
  const status =
    (typeof tracks[0]?.current_status === "string" && tracks[0].current_status) ||
    findValue(body, "current_status") ||
    "In transit";
  const courier = typeof tracks[0]?.courier_name === "string" ? tracks[0].courier_name : findValue(body, "courier_name");
  const activities: TrackingActivity[] = activitiesRaw.map((activity) => ({
    at: typeof activity.date === "string" ? activity.date : new Date().toISOString(),
    status: typeof activity.activity === "string" ? activity.activity : typeof activity.status === "string" ? activity.status : "Update",
    location: typeof activity.location === "string" ? activity.location : undefined,
  }));
  return { status, courier, activities };
}

export function mockServiceability(pincode: string): { rate: number; etaDays: number; courier: string } {
  const blocked = new Set(["111111", "999999", "123456"]);
  if (blocked.has(pincode)) throw new ShopError("This pincode is outside the preview courier network.", 400);
  const metro = ["11", "12", "40", "56", "60", "70", "80"];
  return {
    rate: PREVIEW_SHIPPING_INR,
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

export function serviceabilityResult(
  pincode: string,
  quote: { rate: number; etaDays: number; courier: string },
  _merchandise: number,
  mock: boolean,
): Serviceability {
  const shippingInr = Math.max(0, Math.round(Number.isFinite(quote.rate) ? quote.rate : 0));
  return {
    serviceable: true,
    pincode,
    shippingInr,
    etaDays: quote.etaDays,
    courier: quote.courier,
    mock,
    message: `${quote.courier} · about ${quote.etaDays} days`,
  };
}
