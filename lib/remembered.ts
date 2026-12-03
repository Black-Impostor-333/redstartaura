import { isIndianMobile, normalizeEmail, normalizePhone } from "@/lib/india";

export const REMEMBERED_CODE = "REMEMBERED";

export const REMEMBERED_REPEAT_MESSAGE =
  "REMEMBERED can be used once per customer on any order. After that, it gives 10% off every 3rd bottle of STILL.";

const STILL_ID = "aura-still";

export type RememberedBuyer = {
  userId?: string;
  email?: string;
  phone?: string;
};

export type RememberedOrder = RememberedBuyer & {
  paymentStatus: string;
  discountCode?: string;
  address?: { email?: string; phone?: string };
};

export function isStillItem(item: { productId?: string; slug?: string }) {
  return item.productId === STILL_ID || item.slug === STILL_ID;
}

export function stillBottleCount(items: { productId?: string; slug?: string; qty: number }[]) {
  return items.reduce((sum, item) => sum + (isStillItem(item) ? item.qty : 0), 0);
}

function mobile(phone?: string) {
  if (!phone) return "";
  const digits = normalizePhone(phone);
  return isIndianMobile(digits) ? digits : "";
}

export function sameRememberedCustomer(order: RememberedOrder, buyer: RememberedBuyer) {
  if (buyer.userId && order.userId && buyer.userId === order.userId) return true;
  const email = buyer.email ? normalizeEmail(buyer.email) : "";
  const orderEmail = normalizeEmail(order.email || order.address?.email || "");
  if (email && orderEmail && email === orderEmail) return true;
  const phone = mobile(buyer.phone);
  const orderPhone = mobile(order.phone || order.address?.phone);
  return Boolean(phone && orderPhone && phone === orderPhone);
}

export function hasPaidRemembered(orders: RememberedOrder[], buyer: RememberedBuyer) {
  if (!buyer.userId && !buyer.email?.trim() && !mobile(buyer.phone)) return false;
  return orders.some(
    (order) =>
      order.paymentStatus === "paid" &&
      (order.discountCode || "").toUpperCase() === REMEMBERED_CODE &&
      sameRememberedCustomer(order, buyer),
  );
}

export function rememberedStillDiscount(items: { productId?: string; slug?: string; qty: number; unitPriceInr: number }[]) {
  const still = items.filter(isStillItem);
  const bottles = Math.floor(still.reduce((sum, item) => sum + item.qty, 0) / 3);
  if (bottles < 1) return { discount: 0, bottles: 0, label: "", error: REMEMBERED_REPEAT_MESSAGE };
  let left = bottles;
  let raw = 0;
  for (const line of still) {
    if (left <= 0) break;
    const take = Math.min(left, line.qty);
    raw += line.unitPriceInr * 0.1 * take;
    left -= take;
  }
  return {
    discount: Math.round(raw),
    bottles,
    label: `REMEMBERED: 10% off ${bottles} STILL bottle${bottles === 1 ? "" : "s"}`,
    error: undefined as string | undefined,
  };
}
