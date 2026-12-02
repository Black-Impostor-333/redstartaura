import type { DiscountCode, HomeContent, InventoryItem, Product } from "@/lib/types";

/**
 * Seed catalogue for AURA.
 *
 * Confirmed 10 ml prices, listed in the shop:
 * - AURA ZEST ₹100
 * - AURA BLOOM ₹100
 * - AURA STILL ₹120
 *
 * Unlisted until Reyansh enables them from the admin, after a safety check:
 * - AURA STILL FRESH, AURA LUXE, AURA STILL DARK
 * Their ₹150 prices are placeholders and are marked priceIsPlaceholder.
 * The shop only shows products where active and safetyChecked are both true.
 */

export const SAFETY_COPY =
  "For external use only. This is an alcohol-based eau de parfum. Keep it away from flame, heat, and direct sun. Avoid the eyes and broken skin, and stop if irritation occurs. Do not ingest. Keep the bottle out of reach of children and store it upright, capped. A patch test is wise if your skin is reactive. The notes below describe the scent. The full ingredient list is printed on the pack.";

function ingredients(summary: string) {
  return `Alcohol denat., parfum (fragrance), aqua. The composition is built around ${summary}. The full INCI is printed on the carton.`;
}

function size(
  sku: string,
  priceInr: number,
  stock: number,
  placeholder: boolean,
  note: string,
): Product["sizes"][number] {
  return {
    id: "10ml",
    label: "10 ml",
    volumeMl: 10,
    priceInr,
    priceIsPlaceholder: placeholder,
    priceNote: note,
    sku,
    stock,
    active: true,
  };
}

const confirmed = "Confirmed 10 ml price.";
const placeholderNote = "Placeholder price of ₹150 for 10 ml. Not confirmed. Hidden from the shop until this fragrance is listed.";

export const seedProducts: Product[] = [
  {
    id: "aura-zest",
    slug: "aura-zest",
    position: 0,
    name: "AURA ZEST",
    epithet: "ZEST",
    tagline: "Bright, cut clean.",
    description:
      "A sharp citrus worn close to the skin. Bergamot and lemon zest open it, basil and green tea keep it from turning sweet, and a pale musk leaves the impression of pressed linen.",
    story:
      "Zest is the daytime bottle. Fresh without being loud, and small enough to live in a jacket pocket.",
    families: ["Fresh", "Citrus", "Aromatic"],
    notes: {
      top: ["Bergamot", "Lemon zest", "Mandarin"],
      heart: ["Basil", "Green tea", "Neroli"],
      base: ["White musk", "Cedar"],
    },
    sizes: [size("AURA-ZEST-10", 100, 42, false, confirmed)],
    active: true,
    safetyChecked: true,
    image: "/products/aura-zest.jpg",
    imageAlt: "AURA ZEST, a pale gold eau de parfum photographed with bergamot, lemon, and basil.",
    accent: "#C6A15A",
    ingredients: ingredients("bergamot, lemon zest, basil, and green tea"),
    safety: SAFETY_COPY,
  },
  {
    id: "aura-bloom",
    slug: "aura-bloom",
    position: 1,
    name: "AURA BLOOM",
    epithet: "BLOOM",
    tagline: "A floral, worn softly.",
    description:
      "Rose and peony, sweetened just enough, held by jasmine and a quiet sandalwood. Bloom is elegant company. It stays in the room a little longer than you do.",
    story: "Composed for evenings that do not need to announce themselves.",
    families: ["Sweet", "Floral", "Elegant"],
    notes: {
      top: ["Pear", "Pink pepper"],
      heart: ["Rose", "Peony", "Jasmine"],
      base: ["Vanilla", "Soft musk", "Sandalwood"],
    },
    sizes: [size("AURA-BLOOM-10", 100, 36, false, confirmed)],
    active: true,
    safetyChecked: true,
    image: "/products/aura-bloom.jpg",
    imageAlt: "AURA BLOOM, a blush eau de parfum photographed with a pale rose and jasmine.",
    accent: "#C98B93",
    ingredients: ingredients("rose, peony, jasmine, and sandalwood"),
    safety: SAFETY_COPY,
  },
  {
    id: "aura-still",
    slug: "aura-still",
    position: 2,
    name: "AURA STILL",
    epithet: "STILL",
    tagline: "Stay unforgettable.",
    description:
      "White jasmine over cardamom, sandalwood, and a low amber. Still is the house signature: exotic, woody, and composed rather than loud. People notice it after you have left.",
    story:
      "The navy and gold bottle is the one the house is built around. A 10 ml eau de parfum with a long, quiet trail.",
    families: ["Exotic", "Woody", "Sophisticated"],
    notes: {
      top: ["Cardamom", "Bergamot", "Saffron"],
      heart: ["Jasmine", "Orange blossom"],
      base: ["Sandalwood", "Cedar", "Amber"],
    },
    sizes: [size("AURA-STILL-10", 120, 30, false, confirmed)],
    active: true,
    safetyChecked: true,
    image: "/products/aura-still.jpg",
    imageAlt: "AURA STILL, an amber eau de parfum with a gold cap, white jasmine, and sandalwood on midnight navy.",
    accent: "#A68B4B",
    ingredients: ingredients("jasmine, cardamom, sandalwood, and amber"),
    safety: SAFETY_COPY,
  },
  {
    id: "aura-still-fresh",
    slug: "aura-still-fresh",
    position: 3,
    name: "AURA STILL FRESH",
    epithet: "STILL FRESH",
    tagline: "Freshly unforgettable.",
    description:
      "The woody signature of Still, opened with green leaf and kept floral. A lighter wearing of the same idea, held until it is ready for the shop.",
    story: "Unlisted. Enable it from the atelier once the safety check is done and the price is confirmed.",
    families: ["Fresh", "Floral", "Woody"],
    notes: {
      top: ["Bergamot", "Green leaf"],
      heart: ["Jasmine", "Lily"],
      base: ["Cedar", "White musk"],
    },
    sizes: [size("AURA-STILL-FRESH-10", 150, 0, true, placeholderNote)],
    active: false,
    safetyChecked: false,
    image: "/products/aura-still-fresh.jpg",
    imageAlt: "AURA STILL FRESH, a pale green eau de parfum with jasmine and leaves.",
    accent: "#7E8F78",
    ingredients: ingredients("bergamot, jasmine, and cedar"),
    safety: SAFETY_COPY,
  },
  {
    id: "aura-luxe",
    slug: "aura-luxe",
    position: 4,
    name: "AURA LUXE",
    epithet: "LUXE",
    tagline: "The scent of arrival.",
    description:
      "Clean skin, white tea, and cool woods. Luxe is fresh, precise, and almost quiet. Bergamot, white tea, jasmine, lavender, white musk, sandalwood, and cedarwood.",
    story: "Unlisted. The house card already exists. The bottle waits for a confirmed price and a safety check.",
    families: ["Fresh", "Clean", "Sophisticated"],
    notes: {
      top: ["Bergamot", "White tea"],
      heart: ["Jasmine", "Lavender"],
      base: ["White musk", "Sandalwood", "Cedarwood"],
    },
    sizes: [size("AURA-LUXE-10", 150, 0, true, placeholderNote)],
    active: false,
    safetyChecked: false,
    image: "/products/aura-luxe.jpg",
    imageAlt: "AURA LUXE, a clear eau de parfum with a silver cap on a pearl background.",
    accent: "#B7BCC4",
    ingredients: ingredients("bergamot, white tea, lavender, and cedarwood"),
    safety: SAFETY_COPY,
  },
  {
    id: "aura-still-dark",
    slug: "aura-still-dark",
    position: 5,
    name: "AURA STILL DARK",
    epithet: "STILL DARK",
    tagline: "Embrace the dark.",
    description:
      "A darker reading of Still. Black pepper, incense, and amber, with a floral note that stays in shadow. It stays off the shop until it is safety-checked.",
    story: "In the catalogue so the house can list it later. Not for sale.",
    families: ["Dark", "Woody", "Amber"],
    notes: {
      top: ["Black pepper", "Bergamot"],
      heart: ["Incense", "Dark florals"],
      base: ["Amber", "Cedar", "Vanilla"],
    },
    sizes: [size("AURA-STILL-DARK-10", 150, 0, true, placeholderNote)],
    active: false,
    safetyChecked: false,
    image: "/products/aura-still-dark.jpg",
    imageAlt: "AURA STILL DARK, a dark amber eau de parfum against a near-black background.",
    accent: "#6E5A3C",
    ingredients: ingredients("black pepper, incense, amber, and cedar"),
    safety: SAFETY_COPY,
  },
];

export const seedInventory: InventoryItem[] = [
  {
    id: "pkg-bottle-10",
    name: "10 ml glass bottles",
    sku: "PKG-BTL-10",
    kind: "packaging",
    quantity: 64,
    reorderAt: 24,
    unit: "pieces",
    note: "The sellable bottle. Orders reduce this count.",
  },
  {
    id: "pkg-cap-10",
    name: "Atomiser caps",
    sku: "PKG-CAP-10",
    kind: "packaging",
    quantity: 58,
    reorderAt: 24,
    unit: "pieces",
    note: "Silver and gold caps for the 10 ml bottle.",
  },
  {
    id: "pkg-carton-10",
    name: "10 ml cartons",
    sku: "PKG-CTN-10",
    kind: "packaging",
    quantity: 40,
    reorderAt: 20,
    unit: "pieces",
    note: "",
  },
  {
    id: "pkg-tissue",
    name: "Tissue wraps",
    sku: "PKG-TIS",
    kind: "packaging",
    quantity: 8,
    reorderAt: 20,
    unit: "pieces",
    note: "Below the reorder line, so the atelier shows an alert.",
  },
];

export const seedDiscounts: DiscountCode[] = [
  {
    code: "REMEMBERED",
    type: "percent",
    value: 10,
    active: true,
    minSubtotal: 0,
    label: "Ten percent off the house",
  },
  {
    code: "ATELIER",
    type: "flat",
    value: 30,
    active: true,
    minSubtotal: 129,
    label: "₹30 off orders of ₹129 or more",
  },
  {
    code: "STUDIO",
    type: "percent",
    value: 15,
    active: false,
    minSubtotal: 0,
    label: "Paused code, kept so it can be switched on later",
  },
];

export const seedContent: HomeContent = {
  heroLine: "SCENTS THAT LEAVE AN IMPRESSION.",
  tagline: "BE REMEMBERED.",
  cta: "EXPLORE THE COLLECTION",
  announcement: "10 ml Eau de Parfum · Ships across India",
  storyTitle: "A house of small bottles.",
  storyTeaser:
    "AURA makes 10 ml eaux de parfum for people who would rather be remembered than announced. One house. A short list. Nothing reaches the shop until it has been safety-checked.",
};

export function cloneSeed() {
  return {
    products: structuredClone(seedProducts),
    inventory: structuredClone(seedInventory),
    discounts: structuredClone(seedDiscounts),
    content: structuredClone(seedContent),
  };
}
