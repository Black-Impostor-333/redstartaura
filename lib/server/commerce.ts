import { createHmac, randomUUID, timingSafeEqual } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { cloneSeed } from "@/lib/catalog";
import { isListed, isShopVisible } from "@/lib/pricing";
import { applyDiscount, quantityOffer, withHouseOffers } from "@/lib/pricing";
import { REMEMBERED_CODE, hasPaidRemembered, rememberedStillDiscount, type RememberedBuyer } from "@/lib/remembered";
import { isIndianMobile, normalizeEmail, normalizePhone, PINCODE_FORMAT_MESSAGE, PINCODE_PATTERN, PINCODE_UNSERVICEABLE_MESSAGE } from "@/lib/india";
import { makeOrderId } from "@/lib/format";
import { cartLineKey, lineUnitPrice, sizeLabelWithPremium } from "@/lib/premium-bottle";
import { withTemporarySalePrices } from "@/lib/temporary-sale";
import { ShopError } from "@/lib/server/errors";
import { isAdminEmail, isLive, paymentsMode, shippingMode } from "@/lib/server/mode";
import { readState, updateState, type AppState } from "@/lib/server/persist";
import { hashPassword, verifyPassword } from "@/lib/server/password";
import { bookShipment, delhiveryTrackingUrl, fallbackQuote, liveServiceability, mockServiceability, mockShipment } from "@/lib/server/delhivery";
import { notifyBuyerOfOrder, notifyOwnerOfOrder } from "@/lib/server/owner-email";
import type {
  CheckoutSession,
  CustomerRow,
  FulfilmentStatus,
  Order,
  OrderItem,
  OrderReview,
  Product,
  Serviceability,
  SessionUser,
  ShipmentInfo,
  ShippingOption,
  ShippingPlan,
} from "@/lib/types";

export function matchPaidPurchase(
  orders: Order[],
  input: { email: string; phone?: string; orderId?: string; userId?: string },
) {
  const email = normalizeEmail(input.email);
  const phone = normalizePhone(input.phone || "");
  const phoneOk = isIndianMobile(phone);
  const paid = orders.filter((order) => order.paymentStatus === "paid");
  const samePerson = (order: Order) => {
    if (input.userId && order.userId && order.userId === input.userId) return true;
    if (email && normalizeEmail(order.email || order.address.email) === email) return true;
    const orderPhone = normalizePhone(order.phone || order.address.phone || "");
    return Boolean(phoneOk && isIndianMobile(orderPhone) && orderPhone === phone);
  };
  const wanted = input.orderId?.trim().toUpperCase() ?? "";
  if (wanted) {
    const named = paid.find((order) => order.id.toUpperCase() === wanted && samePerson(order));
    if (named) return named;
  }
  return paid.find(samePerson) ?? null;
}

const PACKAGING = ["pkg-bottle-10", "pkg-cap-10", "pkg-carton-10", "pkg-tissue"];

type QuoteItem = { productId: string; sizeId: string; qty: number; premiumBottle?: boolean };

function quoteFrom(
  state: AppState,
  items: QuoteItem[],
  code: string | undefined,
  shippingInr: number,
  buyer?: RememberedBuyer,
) {
  const lines: OrderItem[] = [];
  for (const item of items) {
    const found = state.products.find((entry) => entry.id === item.productId);
    if (!found || !isListed(found)) throw new ShopError("A fragrance in this order is not listed.");
    const product = withTemporarySalePrices(found);
    const size = product.sizes.find((entry) => entry.id === item.sizeId && entry.active);
    if (!size) throw new ShopError(`${product.name} is not available in that size.`);
    if (item.qty > size.stock) throw new ShopError(`${product.name} has ${size.stock} left.`);
    const premiumBottle = Boolean(item.premiumBottle);
    lines.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      sizeId: size.id,
      sizeLabel: sizeLabelWithPremium(size.label, premiumBottle),
      sku: size.sku,
      qty: item.qty,
      unitPriceInr: lineUnitPrice(size.priceInr, premiumBottle),
      priceIsPlaceholder: size.priceIsPlaceholder,
      premiumBottle: premiumBottle || undefined,
    });
  }
  const subtotal = lines.reduce((sum, line) => sum + line.unitPriceInr * line.qty, 0);
  const units = lines.reduce((sum, line) => sum + line.qty, 0);
  const quantity = quantityOffer(units);
  const discount = applyDiscount(subtotal, state.discounts, code);
  if (discount.error) throw new ShopError(discount.error);
  let codeDiscount = discount.discount;
  if ((discount.code || "").toUpperCase() === REMEMBERED_CODE && buyer && hasPaidRemembered(state.orders, buyer)) {
    const repeat = rememberedStillDiscount(lines);
    if (repeat.error) throw new ShopError(repeat.error);
    codeDiscount = repeat.discount;
  }
  const discountInr = Math.min(subtotal, quantity.discount + codeDiscount);
  const shipping = Math.max(0, Math.round(shippingInr));
  return {
    lines,
    subtotal,
    discount: discountInr,
    discountCode: discount.code,
    shipping,
    total: subtotal - discountInr + shipping,
  };
}

function toPublicProduct(product: Product) {
  const { ingredients, ...publicProduct } = product;
  void ingredients;
  return publicProduct;
}

function catalogPayload(products: Product[], discounts: AppState["discounts"], content: AppState["content"]) {
  return {
    products: products.filter(isShopVisible).map((product) => toPublicProduct(withTemporarySalePrices(product))),
    content,
    offers: withHouseOffers(discounts)
      .filter((discount) => discount.active)
      .map((discount) => ({
        code: discount.code,
        label: discount.label,
        type: discount.type,
        value: discount.value,
        minSubtotal: discount.minSubtotal,
      })),
    preview: !isLive(),
    payments: paymentsMode(),
    shipping: shippingMode(),
  };
}

export async function publicCatalog() {
  try {
    const state = await readState();
    return catalogPayload(state.products, state.discounts, state.content);
  } catch (error) {
    console.error("Catalogue fell back to the seed after a live read failed.", error instanceof Error ? error.message : error);
    const seed = cloneSeed();
    return catalogPayload(seed.products, seed.discounts, seed.content);
  }
}

export async function checkServiceability(pincode: string, units: number, _merchandise: number, preferredMode?: ShippingPlan) {
  if (!PINCODE_PATTERN.test(pincode)) throw new ShopError(PINCODE_FORMAT_MESSAGE);
  const safeUnits = Math.max(1, Math.min(20, units || 1));
  try {
    if (shippingMode() === "delhivery") {
      try {
        const quote = await liveServiceability(pincode, safeUnits);
        return quoteResult(pincode, quote, false, preferredMode);
      } catch (error) {
        if (error instanceof ShopError && error.status === 400) throw error;
        const fallback = fallbackQuote();
        if (Number.isFinite(fallback.rate)) return quoteResult(pincode, fallback, true, preferredMode);
        throw error;
      }
    }
    const preview = mockServiceability(pincode);
    return quoteResult(pincode, preview, true, preferredMode);
  } catch (error) {
    if (error instanceof ShopError && error.status === 400) {
      return {
        serviceable: false,
        pincode,
        shippingInr: 0,
        etaDays: 0,
        courier: "",
        mock: shippingMode() !== "delhivery",
        message: error.message || PINCODE_UNSERVICEABLE_MESSAGE,
      };
    }
    throw error;
  }
}

type QuoteBundle = {
  rate: number;
  etaDays: number;
  courier: string;
  shippingMode?: ShippingPlan;
  options?: ShippingOption[];
};

function pricedOptions(quote: QuoteBundle): ShippingOption[] {
  if (quote.options?.length) return quote.options.filter((option) => option.shippingInr > 0);
  const rate = Math.max(0, Math.ceil(Number.isFinite(quote.rate) ? quote.rate : 0));
  if (rate <= 0) return [];
  return [
    {
      mode: (quote.shippingMode || "Surface") as ShippingPlan,
      label: quote.shippingMode === "Express" ? "Express" : "Surface",
      shippingInr: rate,
      etaDays: quote.etaDays,
      message: quote.etaDays ? `${quote.courier} · about ${quote.etaDays} days` : quote.courier,
    },
  ];
}

/** Pick Express/Surface and use that plan's invoice charge as the shipping line. */
export function pickShippingOption(options: ShippingOption[] | undefined, preferredMode?: ShippingPlan, fallbackMode?: ShippingPlan) {
  const priced = (options || []).filter((option) => option.shippingInr > 0);
  return (
    (preferredMode && priced.find((option) => option.mode === preferredMode)) ||
    (fallbackMode && priced.find((option) => option.mode === fallbackMode)) ||
    priced.find((option) => option.mode === "Express") ||
    priced[0] ||
    null
  );
}

function quoteResult(pincode: string, quote: QuoteBundle, mock: boolean, preferredMode?: ShippingPlan): Serviceability {
  const options = pricedOptions(quote);
  const selected = pickShippingOption(options, preferredMode, quote.shippingMode);
  if (!selected) {
    return {
      serviceable: false,
      pincode,
      shippingInr: 0,
      etaDays: 0,
      courier: "",
      mock,
      message: "Delhivery did not return a shipping rate for this pincode.",
      options: [],
    };
  }
  return {
    serviceable: true,
    pincode,
    shippingInr: selected.shippingInr,
    etaDays: selected.etaDays,
    courier: selected.message.split(" · ")[0] || quote.courier,
    mock,
    message: selected.message,
    shippingMode: selected.mode,
    options,
  };
}

type RazorpayLink = {
  id: string;
  short_url?: string;
  amount?: number;
  status?: string;
  expire_by?: number;
  reference_id?: string;
  payments?: { payment_id?: string; amount?: number; status?: string }[];
  error?: { description?: string };
};

function razorpayAuth() {
  const key = process.env.RAZORPAY_KEY_ID ?? "";
  const secret = process.env.RAZORPAY_KEY_SECRET ?? "";
  return Buffer.from(`${key}:${secret}`).toString("base64");
}

async function razorpayRequest<T extends { error?: { description?: string } }>(path: string, init?: { method?: string; body?: unknown }) {
  const response = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Basic ${razorpayAuth()}`, "Content-Type": "application/json" },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(15000),
  });
  const body = (await response.json().catch(() => null)) as T | null;
  if (!response.ok || !body) {
    throw new ShopError(body?.error?.description || "Razorpay could not start this payment.", 502);
  }
  return body;
}

function siteUrl() {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/$/, "");
  if (!site) throw new ShopError("Set NEXT_PUBLIC_SITE_URL before taking a Razorpay payment.", 500);
  return site;
}

function razorpayContact(phone: string) {
  const digits = normalizePhone(phone);
  if (!isIndianMobile(digits)) throw new ShopError("Enter a valid 10-digit Indian mobile number.");
  return `+91${digits}`;
}

function linkDescription(items: OrderItem[]) {
  const text = items.map((item) => `${item.name} ${item.sizeLabel} × ${item.qty}`).join(", ");
  return (text || "AURA").slice(0, 255);
}

async function createPaymentLink(order: Order, referenceId: string) {
  const expireBy = Math.floor(Date.now() / 1000) + 30 * 60;
  const body = await razorpayRequest<RazorpayLink>("/payment_links", {
    method: "POST",
    body: {
      amount: Math.round(order.total * 100),
      currency: "INR",
      accept_partial: false,
      description: linkDescription(order.items),
      reference_id: referenceId.slice(0, 40),
      customer: {
        name: order.address.fullName.slice(0, 50),
        email: order.email,
        contact: razorpayContact(order.phone),
      },
      notify: { sms: false, email: false },
      reminder_enable: false,
      callback_url: `${siteUrl()}/checkout/confirmation?order=${encodeURIComponent(order.id)}`,
      callback_method: "get",
      expire_by: expireBy,
      notes: { order_id: order.id },
    },
  });
  if (!body.id || !body.short_url) throw new ShopError("Razorpay did not return a payment link.", 502);
  return body;
}

async function fetchPaymentLink(id: string) {
  const body = await razorpayRequest<RazorpayLink>(`/payment_links/${encodeURIComponent(id)}`);
  if (!body.id) throw new ShopError("Razorpay could not confirm this payment link.", 502);
  return body;
}

function signaturesMatch(expected: string, given: string) {
  const left = Buffer.from(expected);
  const right = Buffer.from(given);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function createCheckout(input: {
  items: QuoteItem[];
  address: CheckoutSession["address"];
  discountCode?: string;
  shippingMode?: ShippingPlan;
  userId?: string;
}) {
  const state = await readState();
  const buyer = { userId: input.userId, email: input.address.email, phone: input.address.phone };
  const units = input.items.reduce((sum, item) => sum + item.qty, 0);
  const probe = quoteFrom(state, input.items, input.discountCode, 0, buyer);
  const service = await checkServiceability(input.address.pincode, units, probe.subtotal - probe.discount, input.shippingMode);
  if (!service.serviceable) throw new ShopError(service.message || "We cannot ship to this pincode yet.");
  const requested = input.shippingMode;
  const chosen = requested
    ? pickShippingOption(service.options, requested)
    : pickShippingOption(service.options, service.shippingMode, service.shippingMode);
  if (!chosen || chosen.shippingInr <= 0 || (requested && chosen.mode !== requested)) {
    throw new ShopError(
      requested === "Express"
        ? "Delhivery Express is not priced for this pincode yet. Choose Surface or another address."
        : requested === "Surface"
          ? "Delhivery Surface is not priced for this pincode yet. Choose Express or another address."
          : "Delhivery did not return a shipping rate for this pincode.",
    );
  }
  // Add the chosen plan's invoice charge (Express or Surface) into shipping and the payable total.
  const priced = quoteFrom(state, input.items, input.discountCode, chosen.shippingInr, buyer);
  const reusable = [...state.checkouts].reverse().find((session) => pendingCheckoutMatches(session, input, priced, chosen.mode));
  if (reusable && (paymentsMode() !== "razorpay" || paymentLinkOpen(reusable))) {
    return checkoutPayload(reusable);
  }

  const livePay = paymentsMode() === "razorpay";
  let session = reusable && (!livePay || reusable.orderId) ? reusable : undefined;
  let order = session?.orderId ? state.orders.find((entry) => entry.id === session?.orderId && entry.paymentStatus === "pending") : undefined;
  if (livePay && session && !order) session = undefined;
  if (!session) {
    const now = new Date().toISOString();
    const orderId = makeOrderId();
    const checkoutId = `chk_${randomUUID()}`;
    if (livePay) {
      order = {
        id: orderId,
        userId: input.userId,
        email: input.address.email,
        phone: input.address.phone,
        address: input.address,
        items: priced.lines,
        subtotal: priced.subtotal,
        discount: priced.discount,
        discountCode: priced.discountCode,
        shipping: priced.shipping,
        shippingMode: chosen.mode,
        total: priced.total,
        paymentStatus: "pending",
        paymentMethod: "razorpay",
        fulfilmentStatus: "processing",
        timeline: [{ key: "placed", label: "Awaiting payment", at: now }],
        createdAt: now,
        updatedAt: now,
      };
    }
    session = {
      id: checkoutId,
      userId: input.userId,
      items: priced.lines,
      address: input.address,
      subtotal: priced.subtotal,
      discount: priced.discount,
      discountCode: priced.discountCode,
      shipping: priced.shipping,
      shippingMode: chosen.mode,
      total: priced.total,
      courier: chosen.message.split(" · ")[0] || service.courier,
      etaDays: chosen.etaDays,
      shippingMock: service.mock,
      status: "pending",
      orderId: order?.id,
      createdAt: now,
    };
    const pendingOrder = order;
    const pendingSession = session;
    await updateState((draft) => {
      if (pendingOrder) draft.orders.unshift(pendingOrder);
      draft.checkouts.push(pendingSession);
    });
  }

  if (paymentsMode() === "razorpay" && order && session && !paymentLinkOpen(session)) {
    const linked = await issuePaymentLink(order);
    session.paymentLinkId = linked.id;
    session.paymentLinkUrl = linked.short_url;
    session.paymentLinkExpiresAt = linked.expiresAt;
    const sessionId = session.id;
    const orderId = order.id;
    await updateState((draft) => {
      const current = draft.checkouts.find((entry) => entry.id === sessionId);
      const currentOrder = draft.orders.find((entry) => entry.id === orderId);
      if (current) {
        current.paymentLinkId = linked.id;
        current.paymentLinkUrl = linked.short_url;
        current.paymentLinkExpiresAt = linked.expiresAt;
        current.orderId = orderId;
      }
      if (currentOrder) {
        currentOrder.razorpayPaymentLinkId = linked.id;
        currentOrder.razorpayReferenceId = linked.referenceId;
      }
    });
  }
  if (!session) throw new ShopError("Could not start checkout.");
  return checkoutPayload(session);
}

function paymentLinkOpen(session: CheckoutSession) {
  if (!session.paymentLinkUrl || !session.paymentLinkExpiresAt) return false;
  return Date.parse(session.paymentLinkExpiresAt) > Date.now() + 60_000;
}

async function issuePaymentLink(order: Order) {
  let referenceId = order.razorpayPaymentLinkId ? `${order.id}-${randomUUID().slice(0, 4)}` : order.id;
  let link: RazorpayLink;
  try {
    link = await createPaymentLink(order, referenceId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (!/reference/i.test(message)) throw error;
    referenceId = `${order.id}-${randomUUID().slice(0, 4)}`.slice(0, 40);
    link = await createPaymentLink(order, referenceId);
  }
  const expireSeconds = link.expire_by && link.expire_by > 0 ? link.expire_by : Math.floor(Date.now() / 1000) + 30 * 60;
  return {
    id: link.id,
    short_url: link.short_url || "",
    referenceId: link.reference_id || referenceId,
    expiresAt: new Date(expireSeconds * 1000).toISOString(),
  };
}

function addressKey(address: CheckoutSession["address"]) {
  return [address.fullName, address.phone, address.email, address.line1, address.line2, address.city, address.state, address.pincode].join("|");
}

function pendingCheckoutMatches(
  session: CheckoutSession,
  input: { userId?: string; address: CheckoutSession["address"] },
  priced: { lines: CheckoutSession["items"]; total: number; discountCode?: string },
  shippingMode?: ShippingPlan,
) {
  if (session.status !== "pending") return false;
  const age = Date.now() - Date.parse(session.createdAt);
  if (!Number.isFinite(age) || age < 0 || age > 30 * 60 * 1000) return false;
  if ((session.userId || "") !== (input.userId || "")) return false;
  if (session.total !== priced.total || (session.discountCode || "") !== (priced.discountCode || "")) return false;
  if ((session.shippingMode || "Surface") !== (shippingMode || "Surface")) return false;
  if (addressKey(session.address) !== addressKey(input.address)) return false;
  const key = (items: { productId: string; sizeId: string; qty: number; premiumBottle?: boolean }[]) =>
    items
      .map((item) => `${cartLineKey(item)}:${item.qty}`)
      .sort()
      .join("|");
  return key(session.items) === key(priced.lines);
}

function checkoutPayload(session: CheckoutSession) {
  return {
    checkoutId: session.id,
    quote: {
      items: session.items,
      subtotal: session.subtotal,
      discount: session.discount,
      discountCode: session.discountCode,
      shipping: session.shipping,
      shippingMode: session.shippingMode,
      total: session.total,
      courier: session.courier,
      etaDays: session.etaDays,
      mockShipping: session.shippingMock,
    },
    orderId: session.orderId,
    shortUrl: paymentsMode() === "razorpay" ? session.paymentLinkUrl ?? null : null,
  };
}

export async function confirmPaymentLink(input: {
  orderId?: string;
  paymentId: string;
  paymentLinkId: string;
  referenceId: string;
  status: string;
  signature: string;
}) {
  const secret = process.env.RAZORPAY_KEY_SECRET ?? "";
  if (!secret) throw new ShopError("Razorpay is not configured.", 500);
  const expected = createHmac("sha256", secret)
    .update(`${input.paymentLinkId}|${input.referenceId}|${input.status}|${input.paymentId}`)
    .digest("hex");
  if (!signaturesMatch(expected, input.signature)) throw new ShopError("Payment signature could not be verified.", 400);
  if (input.status !== "paid") return { paid: false as const, status: input.status, orderId: input.orderId || input.referenceId };
  const link = await fetchPaymentLink(input.paymentLinkId);
  if (link.status !== "paid") throw new ShopError("The payment is not complete yet.");
  if (link.reference_id && link.reference_id !== input.referenceId) throw new ShopError("Payment does not match this order.", 400);
  const order = await settlePaidLink({
    orderId: input.orderId,
    referenceId: input.referenceId,
    paymentLinkId: input.paymentLinkId,
    paymentId: input.paymentId,
    amount: link.amount ?? 0,
  });
  return { paid: true as const, order };
}

export async function confirmPaymentLinkWebhook(linkId: string) {
  const link = await fetchPaymentLink(linkId);
  if (link.status !== "paid") throw new ShopError("The payment is not complete yet.", 409);
  const paymentId = link.payments?.find((payment) => payment.payment_id)?.payment_id || "";
  const order = await settlePaidLink({
    referenceId: link.reference_id,
    paymentLinkId: link.id,
    paymentId,
    amount: link.amount ?? 0,
  });
  return order;
}

async function settlePaidLink(input: { orderId?: string; referenceId?: string; paymentLinkId: string; paymentId: string; amount: number }) {
  const state = await readState();
  const found = state.orders.find(
    (order) =>
      (input.orderId && order.id === input.orderId) ||
      (input.referenceId && (order.id === input.referenceId || order.razorpayReferenceId === input.referenceId)) ||
      order.razorpayPaymentLinkId === input.paymentLinkId,
  );
  if (!found) throw new ShopError("This order could not be found.", 404);
  if (input.orderId && input.orderId !== found.id) throw new ShopError("Payment does not match this order.", 400);
  if (input.referenceId && found.razorpayReferenceId && input.referenceId !== found.razorpayReferenceId && input.referenceId !== found.id) {
    throw new ShopError("Payment does not match this order.", 400);
  }
  if (input.amount !== Math.round(found.total * 100)) throw new ShopError("The payment amount does not match this order.", 400);

  let order = found;
  if (found.paymentStatus !== "paid") {
    const saved = await updateState((draft) => {
      const current = draft.orders.find((entry) => entry.id === found.id);
      if (!current || current.paymentStatus === "paid") return;
      const now = new Date().toISOString();
      let stockNote = "";
      try {
        consumeStock(draft, current.items);
      } catch (error) {
        const message = error instanceof Error ? error.message : "The atelier will confirm stock.";
        stockNote = message.replace("Your payment was not taken.", "Payment was received. We will be in touch.");
      }
      const session = draft.checkouts.find((entry) => entry.orderId === current.id || entry.paymentLinkId === input.paymentLinkId);
      if (session?.userId && !current.userId) current.userId = session.userId;
      if (session?.address?.line1 && !current.address?.line1) current.address = session.address;
      if (session?.address?.email && !current.email) current.email = session.address.email;
      if (session?.address?.phone && !current.phone) current.phone = session.address.phone;
      current.paymentStatus = "paid";
      current.razorpayPaymentId = input.paymentId || current.razorpayPaymentId;
      current.razorpayPaymentLinkId = input.paymentLinkId;
      current.updatedAt = now;
      current.timeline.push({ key: "paid", label: "Payment received", at: now, note: "Razorpay" });
      current.timeline.push({ key: "processing", label: "Preparing your bottle", at: now });
      if (stockNote) current.timeline.push({ key: "stock", label: "Stock needs a look", at: now, note: stockNote });
      if (session) {
        session.status = "paid";
        session.orderId = current.id;
      }
    });
    order = saved.orders.find((entry) => entry.id === found.id) ?? found;
  }

  if (!order.address?.line1 || !order.userId || !order.email) {
    const saved = await updateState((draft) => {
      const current = draft.orders.find((entry) => entry.id === found.id);
      const session = draft.checkouts.find((entry) => entry.orderId === found.id || entry.paymentLinkId === input.paymentLinkId);
      if (!current || !session) return;
      if (session.userId && !current.userId) current.userId = session.userId;
      if (session.address?.line1 && !current.address?.line1) current.address = session.address;
      if (session.address?.email && !current.email) current.email = session.address.email;
      if (session.address?.phone && !current.phone) current.phone = session.address.phone;
    });
    order = saved.orders.find((entry) => entry.id === found.id) ?? order;
  }

  if (!order.shipment) {
    const shipment = await attachShipment(order);
    order.shipment = shipment;
    withShipmentActivities(order, shipment);
    const saved = await updateState((draft) => {
      const current = draft.orders.find((entry) => entry.id === order.id);
      if (!current || current.shipment?.awb) return;
      current.shipment = order.shipment;
      current.timeline = order.timeline;
      current.updatedAt = new Date().toISOString();
    });
    order = saved.orders.find((entry) => entry.id === order.id) ?? order;
  }
  try {
    await notifyOwnerOfOrder(order);
  } catch (error) {
    console.error("Could not email the order to the owner.", error instanceof Error ? error.message : "send failed");
  }
  try {
    await notifyBuyerOfOrder(order);
  } catch (error) {
    console.error("Could not email the order to the buyer.", error instanceof Error ? error.message : "send failed");
  }
  return order;
}

function consumeStock(state: AppState, items: OrderItem[]) {
  const units = items.reduce((sum, item) => sum + item.qty, 0);
  for (const item of items) {
    const product = state.products.find((entry) => entry.id === item.productId);
    const size = product?.sizes.find((entry) => entry.id === item.sizeId);
    if (!product || !size || size.stock < item.qty) throw new ShopError(`${item.name} just sold out. Your payment was not taken.`);
    size.stock -= item.qty;
  }
  for (const id of PACKAGING) {
    const supply = state.inventory.find((entry) => entry.id === id);
    if (supply) supply.quantity = Math.max(0, supply.quantity - units);
  }
}

function withShipmentActivities(order: Order, shipment: ShipmentInfo) {
  const at = new Date().toISOString();
  const booked = Boolean(shipment.awb);
  const note = booked ? `${shipment.courier ?? "Courier"} · AWB ${shipment.awb}` : shipment.error;
  if (!note) return;
  const existing = order.timeline.find((event) => event.key === "awb");
  if (existing) {
    existing.label = booked ? "Shipment booked" : "Shipment pending";
    existing.note = note;
    existing.at = at;
    return;
  }
  order.timeline.push({
    key: "awb",
    label: booked ? "Shipment booked" : "Shipment pending",
    at,
    note,
  });
}

export async function verifyCheckout(input: {
  checkoutId: string;
  mock?: boolean;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  userId?: string;
}) {
  const existing = await readState();
  const session = existing.checkouts.find((entry) => entry.id === input.checkoutId);
  if (!session) throw new ShopError("This checkout has expired. Please start again.", 404);
  if (session.status === "paid" && session.orderId) {
    const order = existing.orders.find((entry) => entry.id === session.orderId);
    if (order) return order;
  }
  const age = Date.now() - Date.parse(session.createdAt);
  if (age > 2 * 60 * 60 * 1000) throw new ShopError("This checkout has expired. Please start again.");

  const livePay = paymentsMode() === "razorpay";
  if (livePay) {
    if (input.mock) throw new ShopError("Preview payment is off while Razorpay keys are set.");
    if (!input.razorpayOrderId || !input.razorpayPaymentId || !input.razorpaySignature) {
      throw new ShopError("Payment confirmation was incomplete.");
    }
    if (input.razorpayOrderId !== session.razorpayOrderId) throw new ShopError("Payment does not match this checkout.");
    const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET ?? "")
      .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
      .digest("hex");
    if (!signaturesMatch(expected, input.razorpaySignature)) throw new ShopError("Payment signature could not be verified.", 400);
  } else if (!input.mock) {
    throw new ShopError("Confirm the preview payment to place the order.");
  }

  const orderId = makeOrderId();
  const saved = await updateState((state) => {
    const current = state.checkouts.find((entry) => entry.id === session.id);
    if (!current || current.status === "paid") return;
    const repriced = quoteFrom(
      state,
      current.items.map((item) => ({
        productId: item.productId,
        sizeId: item.sizeId,
        qty: item.qty,
        premiumBottle: item.premiumBottle,
      })),
      current.discountCode,
      current.shipping,
      { userId: input.userId || current.userId, email: current.address.email, phone: current.address.phone },
    );
    if (repriced.total !== current.total) throw new ShopError("The total changed. Review your bag and try again.");
    consumeStock(state, repriced.lines);
    const now = new Date().toISOString();
    const order: Order = {
      id: orderId,
      userId: input.userId || current.userId,
      email: current.address.email,
      phone: current.address.phone,
      address: current.address,
      items: repriced.lines,
      subtotal: repriced.subtotal,
      discount: repriced.discount,
      discountCode: repriced.discountCode,
      shipping: repriced.shipping,
      shippingMode: current.shippingMode,
      total: repriced.total,
      paymentStatus: "paid",
      paymentMethod: livePay ? "razorpay" : "preview",
      razorpayOrderId: input.razorpayOrderId,
      razorpayPaymentId: input.razorpayPaymentId,
      fulfilmentStatus: "processing",
      timeline: [
        { key: "placed", label: "Order placed", at: now },
        { key: "paid", label: "Payment received", at: now, note: livePay ? "Razorpay" : "Preview payment" },
        { key: "processing", label: "Preparing your bottle", at: now },
      ],
      createdAt: now,
      updatedAt: now,
    };
    current.status = "paid";
    current.orderId = order.id;
    state.orders.unshift(order);
  });

  const created = saved.orders.find((order) => order.id === orderId);
  if (!created) {
    const paid = saved.orders.find((order) => order.razorpayPaymentId && order.razorpayPaymentId === input.razorpayPaymentId);
    if (paid) return paid;
    throw new ShopError("This checkout was already completed.", 409);
  }

  const shipment = await attachShipment(created);
  created.shipment = shipment;
  withShipmentActivities(created, shipment);
  await updateState((state) => {
    const index = state.orders.findIndex((order) => order.id === created.id);
    if (index >= 0) state.orders[index] = created;
  });
  return created;
}

async function attachShipment(order: Order): Promise<ShipmentInfo> {
  if (shippingMode() !== "delhivery") return mockShipment(order);
  try {
    return await bookShipment(order);
  } catch (error) {
    return {
      mock: false,
      activities: [],
      status: "Booking failed",
      error: error instanceof Error ? error.message : "Delhivery could not book this order.",
    };
  }
}

function advance(order: Order, status: FulfilmentStatus) {
  if (order.fulfilmentStatus === status) return;
  order.fulfilmentStatus = status;
  order.updatedAt = new Date().toISOString();
  if (status === "dispatched") {
    order.timeline.push({
      key: "dispatched",
      label: "Dispatched",
      at: order.updatedAt,
      note: order.shipment?.awb ? `AWB ${order.shipment.awb}` : undefined,
    });
  }
  if (status === "delivered") {
    if (!order.timeline.some((event) => event.key === "dispatched")) {
      order.timeline.push({ key: "dispatched", label: "Dispatched", at: order.updatedAt });
    }
    order.timeline.push({ key: "delivered", label: "Delivered", at: order.updatedAt });
  }
  if (status === "cancelled") {
    order.timeline.push({ key: "cancelled", label: "Cancelled", at: order.updatedAt });
  }
  if (status === "processing") {
    order.timeline.push({ key: "processing-update", label: "Back in preparation", at: order.updatedAt });
  }
}

export async function refreshTracking(order: Order) {
  if (!order.shipment?.awb || order.shipment.mock || !order.shipment.courier?.startsWith("Delhivery")) return order;
  if (!order.shipment.trackingUrl) order.shipment.trackingUrl = delhiveryTrackingUrl(order.shipment.awb);
  return order;
}

export async function trackOrder(orderId: string, email: string, phone: string) {
  const state = await readState();
  const order = state.orders.find((entry) => entry.id.toLowerCase() === orderId.trim().toLowerCase());
  if (!order) throw new ShopError("We could not find an order with those details.", 404);
  const emailOk = email && normalizeEmail(email) === order.email;
  const phoneOk = phone && normalizePhone(phone) === order.phone;
  if (!emailOk && !phoneOk) throw new ShopError("We could not find an order with those details.", 404);
  return refreshTracking(structuredClone(order));
}

function sameEmail(left?: string, right?: string) {
  return Boolean(left && right && left.trim().toLowerCase() === right.trim().toLowerCase());
}

function orderEmail(order: Order) {
  return (order.email || order.address?.email || "").trim().toLowerCase();
}

export async function ordersForUser(user: SessionUser) {
  const email = user.email.trim().toLowerCase();
  const state = await readState();
  const needsLink = state.orders.some((order) => {
    if (order.paymentStatus !== "paid") return false;
    if (!order.userId && state.checkouts.some((entry) => entry.orderId === order.id && entry.userId)) return true;
    return order.userId !== user.id && sameEmail(orderEmail(order), email);
  });
  const linked = needsLink
    ? await updateState((draft) => {
        for (const order of draft.orders) {
          if (order.paymentStatus !== "paid") continue;
          if (!order.userId) {
            const session = draft.checkouts.find((entry) => entry.orderId === order.id && entry.userId);
            if (session?.userId) order.userId = session.userId;
          }
          if (order.userId !== user.id && sameEmail(orderEmail(order), email)) order.userId = user.id;
        }
      })
    : state;
  return linked.orders
    .filter((order) => order.paymentStatus === "paid" && (order.userId === user.id || sameEmail(orderEmail(order), email)))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export async function claimPaidOrder(orderId: string, user: SessionUser) {
  await updateState((state) => {
    const order = state.orders.find((entry) => entry.id === orderId);
    if (!order) return;
    if (!order.userId || sameEmail(orderEmail(order), user.email)) order.userId = user.id;
    if (!order.email) order.email = user.email;
  });
}

function weakName(name: string, email: string) {
  const local = email.split("@")[0] ?? "";
  return !name.trim() || name.trim() === local;
}

export async function fillProfileFromCheckout(user: SessionUser, name: string, phone: string) {
  const nextName = weakName(user.name, user.email) && name.trim() ? name.trim() : user.name;
  const nextPhone = user.phone || phone;
  if (nextName === user.name && nextPhone === user.phone) return user;
  return updateProfile(user, nextName, nextPhone);
}

export async function saveOrderReview(input: {
  orderId: string;
  email: string;
  ratings: { productId: string; rating: number }[];
  feedback: string;
  recommendations: string;
}) {
  const email = normalizeEmail(input.email);
  const next = await updateState((state) => {
    const order = state.orders.find((entry) => entry.id.toLowerCase() === input.orderId.trim().toLowerCase());
    if (!order || order.paymentStatus !== "paid") throw new ShopError("We could not find a paid order with those details.", 404);
    if (normalizeEmail(order.email || order.address.email) !== email) {
      throw new ShopError("We could not find a paid order with those details.", 404);
    }
    const bought = new Set(order.items.map((item) => item.productId));
    const ratings = input.ratings
      .filter((entry) => bought.has(entry.productId))
      .map((entry) => ({
        productId: entry.productId,
        name: order.items.find((item) => item.productId === entry.productId)?.name || entry.productId,
        rating: Math.round(entry.rating * 10) / 10,
      }));
    const review: OrderReview = {
      ratings,
      feedback: input.feedback.trim(),
      recommendations: input.recommendations.trim(),
      submittedAt: new Date().toISOString(),
    };
    if (!ratings.length && !review.feedback && !review.recommendations) {
      throw new ShopError("Add a rating, a note, or a recommendation, or skip for now.");
    }
    order.review = review;
    order.updatedAt = review.submittedAt;
  });
  const saved = next.orders.find((entry) => entry.id.toLowerCase() === input.orderId.trim().toLowerCase());
  if (!saved?.review) throw new ShopError("The rating could not be saved.", 500);
  const lines = [
    saved.review.ratings.map((entry) => `${entry.name}: ${entry.rating} / 5`).join("; "),
    saved.review.feedback ? `Feedback: ${saved.review.feedback}` : "",
    saved.review.recommendations ? `Recommendations: ${saved.review.recommendations}` : "",
  ].filter(Boolean);
  await saveMessage({
    name: saved.address.fullName || "AURA buyer",
    email: saved.email,
    phone: saved.phone,
    message: lines.join("\n") || "Buyer rating saved with the order.",
    kind: "feedback",
    fragrance: saved.review.ratings.map((entry) => entry.name).join(", "),
    fromBuyer: true,
    orderId: saved.id,
  });
  return saved;
}

export async function saveMessage(input: {
  name: string;
  email: string;
  phone: string;
  message: string;
  kind?: "contact" | "feedback";
  fragrance?: string;
  fromBuyer?: boolean;
  orderId?: string;
}) {
  const message = {
    id: `msg_${randomUUID()}`,
    name: input.name,
    email: input.email,
    phone: input.phone,
    message: input.message,
    kind: input.kind ?? "contact",
    fragrance: input.fragrance?.trim() || undefined,
    fromBuyer: input.fromBuyer || undefined,
    orderId: input.orderId?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };
  await updateState((state) => {
    state.messages.unshift(message);
  });
  return message;
}

export async function adminSnapshot() {
  const state = await readState();
  const paid = state.orders.filter((order) => order.paymentStatus === "paid" && order.fulfilmentStatus !== "cancelled");
  const customers = customerRows(state);
  return {
    preview: !isLive(),
    payments: paymentsMode(),
    shipping: shippingMode(),
    products: state.products,
    inventory: state.inventory,
    discounts: state.discounts,
    content: state.content,
    orders: state.orders,
    messages: state.messages,
    customers,
    stats: {
      revenue: paid.reduce((sum, order) => sum + order.total, 0),
      orders: state.orders.length,
      pending: state.orders.filter((order) => order.paymentStatus === "paid" && order.fulfilmentStatus === "processing").length,
      lowStock: state.inventory.filter((item) => item.quantity <= item.reorderAt).length,
    },
  };
}

function customerRows(state: AppState): CustomerRow[] {
  const map = new Map<string, CustomerRow>();
  for (const user of state.users) {
    map.set(user.email, {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      orders: 0,
      spend: 0,
      createdAt: user.createdAt,
    });
  }
  for (const order of state.orders) {
    const current = map.get(order.email) ?? {
      id: order.email,
      name: order.address.fullName,
      email: order.email,
      phone: order.phone,
      orders: 0,
      spend: 0,
      createdAt: order.createdAt,
    };
    current.orders += 1;
    if (order.paymentStatus === "paid" && order.fulfilmentStatus !== "cancelled") current.spend += order.total;
    if (!current.phone) current.phone = order.phone;
    map.set(order.email, current);
  }
  return [...map.values()].sort((a, b) => b.spend - a.spend);
}

export async function saveProducts(products: Product[]) {
  const slugs = new Set<string>();
  products.forEach((product, position) => {
    if (slugs.has(product.slug)) throw new ShopError("Two fragrances share a slug.");
    slugs.add(product.slug);
    product.position = position;
  });
  await updateState((state) => {
    state.products = products;
  });
}

export async function saveInventory(inventory: AppState["inventory"]) {
  await updateState((state) => {
    state.inventory = inventory;
  });
}

export async function saveDiscounts(discounts: AppState["discounts"]) {
  const codes = new Set<string>();
  for (const discount of discounts) {
    if (codes.has(discount.code)) throw new ShopError("Two codes use the same name.");
    if (discount.type === "percent" && discount.value > 90) throw new ShopError("Percent codes stop at 90.");
    codes.add(discount.code);
  }
  await updateState((state) => {
    state.discounts = discounts;
  });
}

export async function saveContent(content: AppState["content"]) {
  await updateState((state) => {
    state.content = content;
  });
}

export async function updateFulfilment(id: string, status: FulfilmentStatus, book: boolean) {
  const state = await readState();
  const order = state.orders.find((entry) => entry.id === id);
  if (!order) throw new ShopError("Order not found.", 404);
  const next = structuredClone(order);
  if (!next.shipment?.awb && (book || status === "dispatched")) {
    next.shipment = await attachShipment(next);
    withShipmentActivities(next, next.shipment);
  }
  advance(next, status);
  await updateState((draft) => {
    const index = draft.orders.findIndex((entry) => entry.id === id);
    if (index >= 0) draft.orders[index] = next;
  });
  if (next.shipment?.awb && !next.shipment.mock) {
    try {
      await notifyBuyerOfOrder(next);
    } catch (error) {
      console.error("Could not email tracking to the buyer.", error instanceof Error ? error.message : "send failed");
    }
  }
  return next;
}

export async function signupPreview(input: { name: string; email: string; password: string; phone: string }) {
  let userId = "";
  await updateState((state) => {
    if (state.users.some((user) => user.email === input.email)) throw new ShopError("An account already uses that email.");
    userId = `user_${randomUUID()}`;
    state.users.push({
      id: userId,
      name: input.name || "AURA guest",
      email: input.email,
      phone: input.phone,
      passwordHash: hashPassword(input.password),
      createdAt: new Date().toISOString(),
    });
  });
  return userId;
}

export async function signinPreview(email: string, password: string) {
  const state = await readState();
  const user = state.users.find((entry) => entry.email === email);
  if (!user?.passwordHash || !verifyPassword(password, user.passwordHash)) {
    throw new ShopError("Email or password is incorrect.", 401);
  }
  return user.id;
}

export async function userFromId(id: string): Promise<SessionUser | null> {
  const state = await readState();
  const user = state.users.find((entry) => entry.id === id);
  if (!user) return null;
  return { id: user.id, name: user.name, email: user.email, phone: user.phone, admin: isAdminEmail(user.email) };
}

export async function updateProfile(user: SessionUser, name: string, phone: string) {
  let createdAt = new Date().toISOString();
  await updateState((state) => {
    const current = state.users.find((entry) => entry.id === user.id || entry.email === user.email);
    if (current) {
      current.name = name;
      current.phone = phone;
      current.email = user.email;
      createdAt = current.createdAt;
      return;
    }
    state.users.push({ id: user.id, name, email: user.email, phone, createdAt });
  });
  if (isLive()) {
    const { adminDb } = await import("@/lib/server/firebase-admin");
    await (await adminDb()).collection("users").doc(user.id).set({ id: user.id, name, email: user.email, phone, createdAt }, { merge: true });
  }
  return { ...user, name, phone };
}

async function readLiveProfile(uid: string) {
  try {
    const { adminDb } = await import("@/lib/server/firebase-admin");
    const snap = await (await adminDb()).collection("users").doc(uid).get();
    if (!snap.exists) return null;
    const data = snap.data() as { name?: string; phone?: string };
    return { name: data.name || "", phone: data.phone || "" };
  } catch {
    return null;
  }
}

export async function liveUser(token: string): Promise<SessionUser | null> {
  if (!isLive()) return null;
  try {
    const { adminAuth } = await import("@/lib/server/firebase-admin");
    const decoded = await (await adminAuth()).verifyIdToken(token);
    const email = decoded.email?.toLowerCase() ?? "";
    if (!email) return null;
    const admin = decoded.admin === true || (decoded.email_verified === true && isAdminEmail(email));
    const profile = await readLiveProfile(decoded.uid);
    return {
      id: decoded.uid,
      email,
      name: profile?.name || decoded.name || email.split("@")[0],
      phone: profile?.phone || "",
      admin,
    };
  } catch {
    return null;
  }
}

export async function ensureLiveProfile(user: SessionUser, name?: string, phone?: string) {
  await updateState((state) => {
    const current = state.users.find((entry) => entry.id === user.id);
    if (current) {
      if (name && weakName(current.name, current.email)) current.name = name;
      if (phone && !current.phone) current.phone = phone;
      current.email = user.email;
      return;
    }
    state.users.push({
      id: user.id,
      name: name || user.name,
      email: user.email,
      phone: phone || user.phone,
      createdAt: new Date().toISOString(),
    });
  });
}

export async function saveUpload(productId: string, file: File) {
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
    throw new ShopError("Use a JPG, PNG, or WebP image.");
  }
  if (file.size > 1_500_000) throw new ShopError("Use an image under 1.5 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : file.type === "image/gif" ? "gif" : "jpg";
  const filename = `${productId}-${Date.now()}.${ext}`;
  if (isLive()) {
    const token = randomUUID();
    const objectPath = `products/${productId}/${filename}`;
    const { adminBucket } = await import("@/lib/server/firebase-admin");
    const bucketFile = (await adminBucket()).file(objectPath);
    await bucketFile.save(bytes, {
      contentType: file.type,
      metadata: { metadata: { firebaseStorageDownloadTokens: token } },
    });
    const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
    return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(objectPath)}?alt=media&token=${token}`;
  }
  const directory = path.join(process.cwd(), "public", "uploads");
  try {
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, filename), bytes);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException | undefined)?.code;
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
      throw new ShopError("This host cannot store uploaded images. Paste an image URL, or connect Firebase Storage.");
    }
    throw error;
  }
  return `/uploads/${filename}`;
}
