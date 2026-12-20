import type { BottleSize, Product, PublicProduct } from "@/lib/types";

/** End of 10 January 2027, India time. Evening prices stop after this instant. */
export const TEMPORARY_SALE_ENDS_AT_MS = Date.parse("2027-01-10T23:59:59.999+05:30");
export const TEMPORARY_SALE_ENDS_LABEL = "10 January 2027";

/**
 * Evening prices, India time, through 10 January 2027.
 * 7 pm is when most people are home from office, settled, and ready to wear a scent.
 * Regular prices return at 10 pm.
 */
export const EVENING_SALE_START_HOUR = 19;
export const EVENING_SALE_END_HOUR = 22;
export const EVENING_SALE_HOURS_LABEL = "7 to 10 pm";

export const TEMPORARY_SALE_NOTE = `Evening price, ${EVENING_SALE_HOURS_LABEL} India time, through ${TEMPORARY_SALE_ENDS_LABEL}.`;

export const TEMPORARY_SALE_HEADLINE = `Evening prices, ${EVENING_SALE_HOURS_LABEL}, through ${TEMPORARY_SALE_ENDS_LABEL}. Save up to ₹30 a bottle after office hours.`;

export const EVENING_SALE_INVITE = `Special bottle prices every evening, ${EVENING_SALE_HOURS_LABEL} India time, through ${TEMPORARY_SALE_ENDS_LABEL} — when you are home, relaxed, and ready to wear a scent.`;

/** Regular 10 ml prices, used outside the evening window and to show the rupee saving. */
export const REGULAR_PRICES_INR: Record<string, number> = {
  "aura-zest": 119,
  "aura-bloom": 99,
  "aura-still": 169,
  "aura-mystique": 199,
  "aura-exomyst": 199,
  "aura-ocean-mist": 229,
};

/** Listed bottle prices during the evening window. */
export const TEMPORARY_SALE_PRICES_INR: Record<string, number> = {
  "aura-zest": 99,
  "aura-bloom": 99,
  "aura-still": 159,
  "aura-mystique": 179,
  "aura-exomyst": 179,
  "aura-ocean-mist": 199,
};

function indiaHour(now: number) {
  const hour = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    hourCycle: "h23",
  }).format(new Date(now));
  return Number(hour);
}

export function isEveningSaleSeason(now = Date.now()) {
  return now <= TEMPORARY_SALE_ENDS_AT_MS;
}

export function isTemporarySaleActive(now = Date.now()) {
  if (!isEveningSaleSeason(now)) return false;
  const hour = indiaHour(now);
  return hour >= EVENING_SALE_START_HOUR && hour < EVENING_SALE_END_HOUR;
}

export function bottleSaleSaving(productId: string, now = Date.now()) {
  if (!isTemporarySaleActive(now)) return null;
  const regular = REGULAR_PRICES_INR[productId];
  const sale = TEMPORARY_SALE_PRICES_INR[productId];
  if (regular == null || sale == null || sale >= regular) return null;
  return {
    regularInr: regular,
    saleInr: sale,
    saveInr: regular - sale,
    label: `Save ₹${regular - sale} tonight, ${EVENING_SALE_HOURS_LABEL}, through ${TEMPORARY_SALE_ENDS_LABEL}.`,
  };
}

export function temporarySalePriceInr(productId: string, fallbackPriceInr: number, now = Date.now()) {
  const regular = REGULAR_PRICES_INR[productId] ?? fallbackPriceInr;
  if (!isTemporarySaleActive(now)) return regular;
  return TEMPORARY_SALE_PRICES_INR[productId] ?? regular;
}

function saleSize(productId: string, size: BottleSize, now: number): BottleSize {
  const priceInr = temporarySalePriceInr(productId, size.priceInr, now);
  if (priceInr === size.priceInr && !(productId in REGULAR_PRICES_INR)) return size;
  return {
    ...size,
    priceInr,
    priceNote: isTemporarySaleActive(now) && productId in TEMPORARY_SALE_PRICES_INR ? TEMPORARY_SALE_NOTE : size.priceNote,
  };
}

export function withTemporarySalePrices<T extends Pick<Product, "id" | "sizes"> | PublicProduct>(product: T, now = Date.now()): T {
  if (!(product.id in REGULAR_PRICES_INR) && !(product.id in TEMPORARY_SALE_PRICES_INR)) return product;
  return {
    ...product,
    sizes: product.sizes.map((size) => saleSize(product.id, size, now)),
  };
}

export function listedShopPricesCopy(now = Date.now()) {
  if (isTemporarySaleActive(now)) {
    return `Evening prices are on until 10 pm, through ${TEMPORARY_SALE_ENDS_LABEL}. Classic range: Bloom ₹99, Zest ₹99 (save ₹20), Still ₹159 (save ₹10). Mystique and Exomyst are ₹179 (save ₹20), and Ocean Mist is ₹199 (save ₹30).`;
  }
  if (isEveningSaleSeason(now)) {
    return `Classic range: Bloom ₹99, Zest ₹119, Still ₹169. Mystique and Exomyst are ₹199, and Ocean Mist is ₹229. ${EVENING_SALE_INVITE}`;
  }
  return "Classic range: Bloom ₹99, Zest ₹119, Still ₹169. Mystique and Exomyst are ₹199, and Ocean Mist is ₹229.";
}
