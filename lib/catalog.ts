import { ATELIER_OFFER } from "@/lib/pricing";
import type { DiscountCode, HomeContent, InventoryItem, Product } from "@/lib/types";

/**
 * Seed catalogue for AURA.
 *
 * Confirmed 10 ml prices, listed in the shop:
 * - AURA BLOOM ₹99
 * - AURA ZEST ₹119
 * - AURA STILL ₹169
 * - AURA MYSTIQUE ₹179
 * - AURA EXOMYST ₹179
 * - AURA OCEAN MIST ₹199
 *
 * Coming soon (visible, not buyable):
 * - AURA MIDNIGHT, AURA ZEST COOL, AURA ZESTER, AURA STILL EXOCOOL
 *
 * Unlisted until Reyansh enables them from the admin, after a safety check:
 * - AURA STILL FRESH, AURA LUXE, AURA STILL DARK
 * Their ₹150 prices are placeholders and are marked priceIsPlaceholder.
 * The shop shows listed products and coming-soon teases. Buyable only when active,
 * safetyChecked, and not comingSoon.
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
    sizes: [size("AURA-ZEST-10", 119, 42, false, confirmed)],
    active: true,
    safetyChecked: true,
    comingSoon: false,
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
    sizes: [size("AURA-BLOOM-10", 99, 36, false, confirmed)],
    active: true,
    safetyChecked: true,
    comingSoon: false,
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
    sizes: [size("AURA-STILL-10", 169, 30, false, confirmed)],
    active: true,
    safetyChecked: true,
    comingSoon: false,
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
    comingSoon: false,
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
    comingSoon: false,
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
    comingSoon: false,
    image: "/products/aura-still-dark.jpg",
    imageAlt: "AURA STILL DARK, a dark amber eau de parfum against a near-black background.",
    accent: "#6E5A3C",
    ingredients: ingredients("black pepper, incense, amber, and cedar"),
    safety: SAFETY_COPY,
  },
  {
    id: "aura-midnight",
    slug: "aura-midnight",
    position: 6,
    name: "AURA MIDNIGHT",
    epithet: "MIDNIGHT",
    tagline: "After the lights go down.",
    description:
      "A night bottle: cool spice, dark woods, and a soft amber that stays close to the skin. Midnight is composed for late hours — quiet, deep, and not yet in the shop.",
    story: "Coming soon. The house is finishing the blend before it can be listed.",
    families: ["Night", "Woody", "Amber"],
    notes: {
      top: ["Black pepper", "Bergamot"],
      heart: ["Incense", "Night florals"],
      base: ["Amber", "Cedar", "Soft musk"],
    },
    sizes: [size("AURA-MIDNIGHT-10", 150, 0, true, placeholderNote)],
    active: false,
    safetyChecked: false,
    comingSoon: true,
    image: "/products/aura-still-dark.jpg",
    imageAlt: "AURA MIDNIGHT, a coming-soon eau de parfum tease against a deep background.",
    accent: "#1B2433",
    ingredients: ingredients("black pepper, incense, amber, and cedar"),
    safety: SAFETY_COPY,
  },
  {
    id: "aura-mystique",
    slug: "aura-mystique",
    position: 7,
    name: "AURA MYSTIQUE",
    epithet: "MYSTIQUE",
    tagline: "An enigma in every note.",
    description:
      "An intriguing fragrance that explores the deeper, more mysterious side of exotic perfumery. Mystique is exotic and mysterious from the very first spray — distinctive, captivating, and already deep before the hours pass. One spray is enough to mesmerise anyone.",
    story: "For those who find beauty in the unexplored. Mysterious, exotic, intriguing, and refined from the opening — not a scent that waits to become itself.",
    families: ["Exotic", "Elegant", "Mysterious"],
    notes: {
      top: ["Pink pepper", "Warm spice"],
      heart: ["Jasmine", "Exotic florals", "Incense"],
      base: ["Sandalwood", "Amber", "Soft musk"],
    },
    sizes: [size("AURA-MYSTIQUE-10", 179, 28, false, confirmed)],
    active: true,
    safetyChecked: true,
    comingSoon: false,
    image: "/products/aura-mystique.jpg",
    imageAlt: "AURA MYSTIQUE, a violet eau de parfum on a lilac background with purple florals and amethyst.",
    accent: "#6B4F8A",
    ingredients: ingredients("warm spice, exotic florals, incense, sandalwood, and amber"),
    safety: SAFETY_COPY,
  },
  {
    id: "aura-zest-cool",
    slug: "aura-zest-cool",
    position: 8,
    name: "AURA ZEST COOL",
    epithet: "ZEST COOL",
    tagline: "Citrus, chilled.",
    description:
      "Zest turned cooler: lemon zest and mint over green tea and a pale musk. Fresh for warm days, held until the house is ready to list it.",
    story: "Coming soon. A cooler lane of the Zest idea.",
    families: ["Fresh", "Citrus", "Cool"],
    notes: {
      top: ["Lemon zest", "Mint", "Bergamot"],
      heart: ["Green tea", "Basil"],
      base: ["White musk", "Driftwood"],
    },
    sizes: [size("AURA-ZEST-COOL-10", 150, 0, true, placeholderNote)],
    active: false,
    safetyChecked: false,
    comingSoon: true,
    image: "/products/aura-zest.jpg",
    imageAlt: "AURA ZEST COOL, a coming-soon cool citrus eau de parfum tease.",
    accent: "#6A8F9C",
    ingredients: ingredients("lemon zest, mint, green tea, and musk"),
    safety: SAFETY_COPY,
  },
  {
    id: "aura-zester",
    slug: "aura-zester",
    position: 9,
    name: "AURA ZESTER",
    epithet: "ZESTER",
    tagline: "Sharper cut.",
    description:
      "A brighter, punchier citrus than Zest — mandarin and grapefruit up front, aromatic herbs in the middle, clean woods underneath. Coming soon to the shop.",
    story: "Coming soon. For people who want the citrus louder.",
    families: ["Citrus", "Aromatic", "Fresh"],
    notes: {
      top: ["Grapefruit", "Mandarin", "Lemon"],
      heart: ["Neroli", "Basil"],
      base: ["Cedar", "White musk"],
    },
    sizes: [size("AURA-ZESTER-10", 150, 0, true, placeholderNote)],
    active: false,
    safetyChecked: false,
    comingSoon: true,
    image: "/products/aura-zest.jpg",
    imageAlt: "AURA ZESTER, a coming-soon sharp citrus eau de parfum tease.",
    accent: "#D4A84B",
    ingredients: ingredients("grapefruit, mandarin, neroli, and cedar"),
    safety: SAFETY_COPY,
  },
  {
    id: "aura-still-exocool",
    slug: "aura-still-exocool",
    position: 10,
    name: "AURA STILL EXOCOOL",
    epithet: "STILL EXOCOOL",
    tagline: "Exotic, cooled.",
    description:
      "Still’s woody-floral signature opened with a cooler breeze — cardamom, jasmine, and sandalwood with a mint-cool finish. Teased now; listed when ready.",
    story: "Coming soon. A cooler reading of the house signature.",
    families: ["Exotic", "Woody", "Cool"],
    notes: {
      top: ["Cardamom", "Mint", "Bergamot"],
      heart: ["Jasmine", "Orange blossom"],
      base: ["Sandalwood", "Cedar", "Cool musk"],
    },
    sizes: [size("AURA-STILL-EXOCOOL-10", 150, 0, true, placeholderNote)],
    active: false,
    safetyChecked: false,
    comingSoon: true,
    image: "/products/aura-still.jpg",
    imageAlt: "AURA STILL EXOCOOL, a coming-soon cool exotic eau de parfum tease.",
    accent: "#5C7A7A",
    ingredients: ingredients("cardamom, mint, jasmine, and sandalwood"),
    safety: SAFETY_COPY,
  },
  {
    id: "aura-exomyst",
    slug: "aura-exomyst",
    position: 11,
    name: "AURA EXOMYST",
    epithet: "EXOMYST",
    tagline: "Mystery in every note.",
    description:
      "An evocative fragrance that brings together warmth, depth and quiet sophistication. EXOMYST changes on skin with time — it becomes exotic and mysterious as the hours pass, creating an atmosphere that feels timeless and intriguing. One spray is enough to get you thinking: how is that smell coming?",
    story:
      "Fragrance personality: Mysterious · Woody · Elegant · Sophisticated. For those who leave an impression without saying a word. Unlike Mystique, which is exotic and mysterious from the first spray, Exomyst unfolds into that character with the passage of time.",
    families: ["Mysterious", "Woody", "Elegant", "Sophisticated"],
    notes: {
      top: ["Bergamot", "Warm spice"],
      heart: ["Incense", "Exotic woods"],
      base: ["Amber", "Sandalwood", "Musk"],
    },
    sizes: [size("AURA-EXOMYST-10", 179, 24, false, confirmed)],
    active: true,
    safetyChecked: true,
    comingSoon: false,
    image: "/products/aura-still-dark.jpg",
    imageAlt: "AURA EXOMYST, a mysterious woody eau de parfum with warmth and quiet sophistication.",
    accent: "#5A4A3C",
    ingredients: ingredients("warm spice, incense, amber, and sandalwood"),
    safety: SAFETY_COPY,
  },
  {
    id: "aura-ocean-mist",
    slug: "aura-ocean-mist",
    position: 12,
    name: "AURA OCEAN MIST",
    epithet: "OCEAN MIST",
    tagline: "The essence of the endless blue.",
    description:
      "Inspired by the refreshing atmosphere of the open sea. Ocean Mist captures a cool ocean breeze, clean blue waters, and the peaceful luxury of a seaside escape — freshness at the centre, with a soft floral heart and a warm, subtly sweet finish. Unlike a strongly citrusy or heavily floral perfume, its sweetness complements the aquatic character rather than competing with it.",
    story:
      "Aquatic Luxury Collection. Fragrance personality: Aquatic · Fresh · Cool · Elegant · Sweet · Luxurious · Sophisticated. The feeling of standing beside a beautiful blue ocean, with cool sea air, a peaceful atmosphere, and a touch of understated luxury. Where freshness meets the endless blue.",
    families: ["Aquatic", "Fresh", "Cool", "Elegant", "Luxurious"],
    notes: {
      top: ["Sea breeze", "Cool aquatic accord", "Bergamot mist"],
      heart: ["White florals", "Sea jasmine", "Soft marine bloom"],
      base: ["Warm musk", "Driftwood", "Subtle amber sweet"],
    },
    sizes: [size("AURA-OCEAN-MIST-10", 199, 26, false, confirmed)],
    active: true,
    safetyChecked: true,
    comingSoon: false,
    image: "/products/aura-ocean-mist.jpg",
    imageAlt: "AURA OCEAN MIST, an aquatic blue eau de parfum with sea glass, white florals, and soft mist.",
    accent: "#3A6B8C",
    ingredients: ingredients("aquatic accords, sea jasmine, white florals, musk, and driftwood"),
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
  { ...ATELIER_OFFER },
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
