export const DEFAULT_META_PIXEL_ID = "1623296322876492";

export function metaPixelId() {
  const fromEnv = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();
  return fromEnv || DEFAULT_META_PIXEL_ID;
}

type PixelParams = Record<string, string | number | string[] | undefined>;

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackMeta(event: string, params?: PixelParams) {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  if (params) window.fbq("track", event, params);
  else window.fbq("track", event);
}

export function trackAddToCart(input: { id: string; name: string; value: number; qty: number }) {
  trackMeta("AddToCart", {
    content_ids: [input.id],
    content_name: input.name,
    content_type: "product",
    value: Math.max(0, input.value) * Math.max(1, input.qty),
    currency: "INR",
    num_items: input.qty,
  });
}

export function trackInitiateCheckout(input: { ids: string[]; value: number; numItems: number }) {
  trackMeta("InitiateCheckout", {
    content_ids: input.ids,
    content_type: "product",
    value: input.value,
    currency: "INR",
    num_items: input.numItems,
  });
}

export function trackPurchase(input: { orderId: string; ids: string[]; value: number; numItems: number }) {
  const key = `aura.pixel.purchase.${input.orderId}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    /* Private mode can block sessionStorage; still send the event once this mount. */
  }
  trackMeta("Purchase", {
    content_ids: input.ids,
    content_type: "product",
    value: input.value,
    currency: "INR",
    num_items: input.numItems,
    order_id: input.orderId,
  });
}
