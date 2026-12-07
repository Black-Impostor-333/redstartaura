import { isIndianMobile, normalizePhone, parcelWeightKg } from "@/lib/india";
import { PREVIEW_SHIPPING_INR } from "@/lib/pricing";
import { ShopError } from "@/lib/server/errors";
import type { Order, ShipmentInfo, ShippingOption, ShippingPlan } from "@/lib/types";

const FALLBACK_SHIPPING_INR = PREVIEW_SHIPPING_INR;

const PLANS: { mode: ShippingPlan; md: "E" | "S"; mot: "E" | "S"; fallbackEta: number }[] = [
  { mode: "Express", md: "E", mot: "E", fallbackEta: 2 },
  { mode: "Surface", md: "S", mot: "S", fallbackEta: 4 },
];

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
  if (typeof record.error === "string" && record.error.trim()) parts.push(record.error.trim());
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

function readAmount(body: unknown) {
  const row = Array.isArray(body) ? body[0] : body;
  const amount = row && typeof row === "object" ? (row as { total_amount?: unknown }).total_amount : undefined;
  return typeof amount === "number" ? amount : typeof amount === "string" ? Number(amount) : NaN;
}

function readTatDays(body: unknown, fallback: number) {
  const visit = (value: unknown): number | null => {
    if (!value || typeof value !== "object") return null;
    const record = value as Record<string, unknown>;
    for (const key of ["tat", "expected_tat", "TAT", "days"]) {
      const raw = record[key];
      const numeric = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : NaN;
      if (Number.isFinite(numeric) && numeric > 0) return Math.max(1, Math.round(numeric));
    }
    for (const nested of [record.data, record.result, record.response]) {
      const found = visit(nested);
      if (found) return found;
    }
    return null;
  };
  return visit(body) ?? fallback;
}

async function quotePlan(mode: ShippingPlan, md: "E" | "S", mot: "E" | "S", pincode: string, grams: number, fallbackEta: number): Promise<ShippingOption | null> {
  try {
    const params = new URLSearchParams({
      md,
      ss: "Delivered",
      d_pin: pincode,
      o_pin: delhiveryPickupPincode(),
      cgm: String(grams),
      pt: "Pre-paid",
    });
    const priced = await delhivery(`/api/kinko/v1/invoice/charges/.json?${params.toString()}`);
    const numeric = readAmount(priced);
    if (!Number.isFinite(numeric)) return null;

    let etaDays = fallbackEta;
    try {
      const tatParams = new URLSearchParams({
        origin_pin: delhiveryPickupPincode(),
        destination_pin: pincode,
        mot,
        pdt: "Pre-paid",
      });
      const tat = await delhivery(`/api/dc/expected_tat?${tatParams.toString()}`);
      etaDays = readTatDays(tat, fallbackEta);
    } catch {
      etaDays = fallbackEta;
    }

    const rate = Math.max(0, Math.ceil(numeric));
    const label = mode === "Express" ? "Express" : "Surface";
    return {
      mode,
      label,
      shippingInr: rate,
      etaDays,
      message: `Delhivery ${label} · about ${etaDays} day${etaDays === 1 ? "" : "s"}`,
    };
  } catch {
    return null;
  }
}

export async function liveServiceability(pincode: string, units: number) {
  const body = await delhivery(`/c/api/pin-codes/json/?filter_codes=${encodeURIComponent(pincode)}`);
  const codes = body && typeof body === "object" ? (body as { delivery_codes?: unknown }).delivery_codes : undefined;
  if (!Array.isArray(codes) || codes.length === 0) {
    throw new ShopError("Sorry, we don't deliver to this pincode yet.", 400);
  }

  const grams = chargeableGrams(units);
  const options = (
    await Promise.all(PLANS.map((plan) => quotePlan(plan.mode, plan.md, plan.mot, pincode, grams, plan.fallbackEta)))
  ).filter((option): option is ShippingOption => Boolean(option));

  if (!options.length) throw new ShopError("Delhivery did not return a shipping rate.", 502);

  // Prefer Express when Delhivery quotes it so checkout defaults to the faster lane.
  const preferred = options.find((option) => option.mode === "Express") ?? options[0];
  return {
    rate: preferred.shippingInr,
    etaDays: preferred.etaDays,
    courier: `Delhivery ${preferred.label}`,
    shippingMode: preferred.mode,
    options,
  };
}

export function fallbackQuote() {
  return {
    rate: FALLBACK_SHIPPING_INR,
    etaDays: 4,
    courier: "Delhivery Surface",
    shippingMode: "Surface" as ShippingPlan,
    options: [
      {
        mode: "Express" as const,
        label: "Express",
        shippingInr: Math.max(FALLBACK_SHIPPING_INR + 40, Math.ceil(FALLBACK_SHIPPING_INR * 1.35)),
        etaDays: 2,
        message: "Delhivery Express · about 2 days",
      },
      {
        mode: "Surface" as const,
        label: "Surface",
        shippingInr: FALLBACK_SHIPPING_INR,
        etaDays: 4,
        message: "Delhivery Surface · about 4 days",
      },
    ] satisfies ShippingOption[],
  };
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
  const shippingMode: ShippingPlan = order.shippingMode === "Express" ? "Express" : "Surface";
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
        shipping_mode: shippingMode,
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
    courier: `Delhivery ${shippingMode}`,
    status: waybill ? status || "Manifested" : "Booking failed",
    trackingUrl: waybill ? delhiveryTrackingUrl(waybill) : undefined,
    activities: [{ at: new Date().toISOString(), status: waybill ? `Handed to Delhivery ${shippingMode}` : "Delhivery did not return a waybill", location: "AURA atelier" }],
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

export function mockServiceability(pincode: string): {
  rate: number;
  etaDays: number;
  courier: string;
  shippingMode: ShippingPlan;
  options: ShippingOption[];
} {
  const blocked = new Set(["111111", "999999", "123456"]);
  if (blocked.has(pincode)) throw new ShopError("This pincode is outside the preview courier network.", 400);
  const metro = ["11", "12", "40", "56", "60", "70", "80"].some((prefix) => pincode.startsWith(prefix));
  const options: ShippingOption[] = [
    {
      mode: "Express",
      label: "Express",
      shippingInr: Math.max(FALLBACK_SHIPPING_INR + 40, Math.ceil(FALLBACK_SHIPPING_INR * 1.35)),
      etaDays: metro ? 2 : 3,
      message: `AURA Dispatch Express · about ${metro ? 2 : 3} days`,
    },
    {
      mode: "Surface",
      label: "Surface",
      shippingInr: FALLBACK_SHIPPING_INR,
      etaDays: metro ? 3 : 5,
      message: `AURA Dispatch Surface · about ${metro ? 3 : 5} days`,
    },
  ];
  const preferred = options[0];
  return {
    rate: preferred.shippingInr,
    etaDays: preferred.etaDays,
    courier: preferred.message.split(" · ")[0],
    shippingMode: preferred.mode,
    options,
  };
}

export function mockShipment(order: Order): ShipmentInfo {
  const awb = `PV${order.id.replace(/\W/g, "").slice(-8)}`;
  const shippingMode = order.shippingMode === "Express" ? "Express" : "Surface";
  return {
    mock: true,
    awb,
    orderId: `preview-${order.id}`,
    shipmentId: `preview-${order.id}`,
    courier: `AURA Dispatch ${shippingMode}`,
    status: "Processing",
    activities: [{ at: order.createdAt, status: `Shipment reserved in preview (${shippingMode})`, location: "AURA atelier" }],
  };
}
