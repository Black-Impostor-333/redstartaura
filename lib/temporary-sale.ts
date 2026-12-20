import type { BottleSize, Product, PublicProduct } from "@/lib/types";

/** End of 10 January 2027, India time. Regular prices return after this instant. */
export const TEMPORARY_SALE_ENDS_AT_MS = Date.parse("2027-01-10T23:59:59.999+05:30");

export const TEMPORARY_SALE_NOTE = "Temporary sale price until 10 January 2027.";

/** Listed bottle prices while the temporary sale is open. */
export const TEMPORARY_SALE_PRICES_INR: Record<string, number> = {
  "aura-zest": 99,
  "aura-bloom": 99,
  "aura-still": 159,
  "aura-mystique": 179,
  "aura-exomyst": 179,
  "aura-ocean-mist": 199,
};

export function isTemporarySaleActive(now = Date.now()) {
  return now <= TEMPORARY_SALE_ENDS_AT_MS;
}

export function temporarySalePriceInr(productId: string, regularPriceInr: number, now = Date.now()) {
  if (!isTemporarySaleActive(now)) return regularPriceInr;
  return TEMPORARY_SALE_PRICES_INR[productId] ?? regularPriceInr;
}

function saleSize(productId: string, size: BottleSize, now: number): BottleSize {
  const priceInr = temporarySalePriceInr(productId, size.priceInr, now);
  if (priceInr === size.priceInr) return size;
  return { ...size, priceInr, priceNote: TEMPORARY_SALE_NOTE };
}

export function withTemporarySalePrices<T extends Pick<Product, "id" | "sizes"> | PublicProduct>(product: T, now = Date.now()): T {
  if (!isTemporarySaleActive(now) || !(product.id in TEMPORARY_SALE_PRICES_INR)) return product;
  return {
    ...product,
    sizes: product.sizes.map((size) => saleSize(product.id, size, now)),
  };
}

export function listedShopPricesCopy(now = Date.now()) {
  if (isTemporarySaleActive(now)) {
    return "Classic range: Bloom ₹99, Zest ₹99, Still ₹159. Mystique and Exomyst are ₹179, and Ocean Mist is ₹199. These temporary prices last until 10 January 2027.";
  }
  return "Classic range: Bloom ₹99, Zest ₹119, Still ₹169. Mystique and Exomyst are ₹199, and Ocean Mist is ₹229.";
}
