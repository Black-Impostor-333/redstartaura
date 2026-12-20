import type { DiscountCode, Product, PublicProduct } from "@/lib/types";
import { TEMPORARY_SALE_ENDS_LABEL, isTemporarySaleActive } from "@/lib/temporary-sale";

export const PREVIEW_SHIPPING_INR = 49;

/** The only ATELIER definition. Seed, copy, and checkout all read this. */
export const ATELIER_OFFER: DiscountCode = {
  code: "ATELIER",
  type: "flat",
  value: 30,
  active: true,
  minSubtotal: 249,
  label: "₹30 off orders of ₹249 or more",
};

export function withHouseOffers(discounts: DiscountCode[]): DiscountCode[] {
  let found = false;
  const next = discounts.map((discount) => {
    if (discount.code.trim().toUpperCase() !== ATELIER_OFFER.code) return discount;
    found = true;
    return { ...ATELIER_OFFER };
  });
  return found ? next : [...next, { ...ATELIER_OFFER }];
}

export function isListed(product: Pick<Product, "active" | "safetyChecked" | "comingSoon"> | PublicProduct) {
  return product.active && product.safetyChecked && !product.comingSoon;
}

export function isComingSoon(product: Pick<Product, "comingSoon" | "active" | "safetyChecked"> | PublicProduct) {
  return Boolean(product.comingSoon) && !isListed(product);
}

export function isShopVisible(product: Pick<Product, "comingSoon" | "active" | "safetyChecked"> | PublicProduct) {
  return isListed(product) || isComingSoon(product);
}

export function activeSizes(product: Pick<Product, "sizes"> | PublicProduct) {
  return product.sizes.filter((size) => size.active);
}

export function primarySize(product: Pick<Product, "sizes"> | PublicProduct) {
  return activeSizes(product)[0] ?? product.sizes[0];
}

/** Automatic house offers. The better tier applies once per order, through the sale window. */
export const SELECT_SAVE_OFFERS = [
  { units: 3, saveInr: 30, label: `Select three, save ₹30 until ${TEMPORARY_SALE_ENDS_LABEL}.` },
  { units: 6, saveInr: 60, label: `Select six, save ₹60 until ${TEMPORARY_SALE_ENDS_LABEL}.` },
] as const;

export function quantityOffer(units: number, now = Date.now()) {
  const count = Math.max(0, Math.floor(units));
  if (!isTemporarySaleActive(now)) return { discount: 0, label: "", units: count };
  const match = [...SELECT_SAVE_OFFERS].reverse().find((offer) => count >= offer.units);
  if (!match) return { discount: 0, label: "", units: count };
  return { discount: match.saveInr, label: match.label, units: count };
}

export function selectSaveOffersActive(now = Date.now()) {
  return isTemporarySaleActive(now);
}

export function applyDiscount(subtotal: number, discounts: DiscountCode[], rawCode?: string) {
  const code = rawCode?.trim().toUpperCase() ?? "";
  if (!code) return { discount: 0, code: undefined as string | undefined, label: "" };
  const match = withHouseOffers(discounts).find((entry) => entry.code.toUpperCase() === code);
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
  "Classic",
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
  "Cool",
  "Minty",
  "Creamy",
  "Herbal",
  "Refined",
  "Airy",
  "Night",
  "Mysterious",
  "Aquatic",
  "Luxurious",
];
