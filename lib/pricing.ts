import type { DiscountCode, Product } from "@/lib/types";

export const FREE_SHIPPING_THRESHOLD = 399;
export const PREVIEW_SHIPPING_INR = 49;

export function isListed(product: Product) {
  return product.active && product.safetyChecked;
}

export function activeSizes(product: Product) {
  return product.sizes.filter((size) => size.active);
}

export function primarySize(product: Product) {
  return activeSizes(product)[0] ?? product.sizes[0];
}

export function shippingForSubtotal(subtotal: number, courierRate?: number) {
  if (subtotal <= 0) return 0;
  if (subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
  return Math.max(0, Math.round(courierRate ?? PREVIEW_SHIPPING_INR));
}

export function applyDiscount(subtotal: number, discounts: DiscountCode[], rawCode?: string) {
  const code = rawCode?.trim().toUpperCase() ?? "";
  if (!code) return { discount: 0, code: undefined as string | undefined, label: "" };
  const match = discounts.find((entry) => entry.code.toUpperCase() === code);
  if (!match) return { discount: 0, code, label: "", error: "That code is not recognised." };
  if (!match.active) return { discount: 0, code, label: "", error: "That code is not active." };
  if (subtotal < match.minSubtotal) {
    return {
      discount: 0,
      code,
      label: match.label,
      error: `Add ${match.minSubtotal - subtotal} more for ${match.code}.`,
    };
  }
  const discount =
    match.type === "percent"
      ? Math.min(subtotal, Math.round((subtotal * match.value) / 100))
      : Math.min(subtotal, Math.round(match.value));
  return { discount, code: match.code, label: match.label };
}

export const FAMILY_ORDER = [
  "Fresh",
  "Citrus",
  "Aromatic",
  "Sweet",
  "Floral",
  "Elegant",
  "Exotic",
  "Woody",
  "Sophisticated",
  "Clean",
  "Dark",
  "Amber",
];
