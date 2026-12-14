/** Optional packaging upgrade on any listed 10 ml bottle. */
export const PREMIUM_BOTTLE_INR = 29;
export const PREMIUM_BOTTLE_LABEL = "Premium bottle";
export const PREMIUM_BOTTLE_DETAIL = "Square, sleek-finish 10 ml bottle";

export function lineUnitPrice(basePriceInr: number, premiumBottle?: boolean) {
  return Math.max(0, Math.round(basePriceInr)) + (premiumBottle ? PREMIUM_BOTTLE_INR : 0);
}

export function sizeLabelWithPremium(sizeLabel: string, premiumBottle?: boolean) {
  return premiumBottle ? `${sizeLabel} · ${PREMIUM_BOTTLE_LABEL}` : sizeLabel;
}

export function cartLineKey(line: { productId: string; sizeId: string; premiumBottle?: boolean }) {
  return `${line.productId}:${line.sizeId}:${line.premiumBottle ? "1" : "0"}`;
}
