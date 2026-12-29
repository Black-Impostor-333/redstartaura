import type { PublicProduct } from "@/lib/types";

export const SCENT_PREFERENCE_KEY = "aura.scentPreference.v1";

export const STRENGTH_CHOICES = [
  { id: "mild", label: "Mild", hint: "Worn close. Soft, fresh, or quiet." },
  { id: "strong", label: "Strong", hint: "Present from the first spray. A longer trail." },
] as const;

export const TASTE_CHOICES = [
  {
    id: "fresh-citrus",
    label: "Fresh & citrus",
    hint: "Bergamot, lemon zest, green tea, herbs.",
    families: ["Fresh", "Citrus", "Aromatic", "Herbal", "Minty"],
  },
  {
    id: "floral-sweet",
    label: "Floral & sweet",
    hint: "Rose, peony, jasmine, creamy florals.",
    families: ["Floral", "Sweet", "Creamy"],
  },
  {
    id: "woody-exotic",
    label: "Woody & exotic",
    hint: "Sandalwood, cardamom, amber, spice.",
    families: ["Woody", "Exotic", "Sophisticated", "Amber", "Dark"],
  },
  {
    id: "aquatic-cool",
    label: "Aquatic & cool",
    hint: "Sea breeze, mint, cool air.",
    families: ["Aquatic", "Cool", "Airy"],
  },
  {
    id: "mysterious",
    label: "Mysterious",
    hint: "Incense, night woods, a deeper trail.",
    families: ["Mysterious", "Night"],
  },
] as const;

export type StrengthId = (typeof STRENGTH_CHOICES)[number]["id"];
export type TasteId = (typeof TASTE_CHOICES)[number]["id"];

export type ScentPreference = {
  strength: StrengthId;
  tastes: TasteId[];
};

/** Strength taken from each bottle's own copy: loud / one-spray presence vs worn softly. */
const STRENGTH_BY_ID: Record<string, StrengthId> = {
  "aura-zest": "mild",
  "aura-bloom": "mild",
  "aura-still": "mild",
  "aura-mystique": "strong",
  "aura-exomyst": "strong",
  "aura-ocean-mist": "mild",
  "aura-midnight": "mild",
  "aura-zest-cool": "mild",
  "aura-zester": "strong",
  "aura-still-exocool": "mild",
  "aura-zest-ice": "mild",
  "aura-ylang-mystique": "strong",
  "aura-herbal-noir": "mild",
  "aura-zest-enhanced": "mild",
  "aura-ocean-mist-enhanced": "mild",
  "aura-still-fresh": "mild",
  "aura-luxe": "mild",
  "aura-still-dark": "strong",
};

export function isStrengthId(value: unknown): value is StrengthId {
  return value === "mild" || value === "strong";
}

export function isTasteId(value: unknown): value is TasteId {
  return TASTE_CHOICES.some((choice) => choice.id === value);
}

export function parseScentPreference(raw: unknown): ScentPreference | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as { strength?: unknown; tastes?: unknown };
  if (!isStrengthId(value.strength) || !Array.isArray(value.tastes)) return null;
  const tastes = value.tastes.filter(isTasteId);
  if (!tastes.length) return null;
  return { strength: value.strength, tastes: [...new Set(tastes)] };
}

const preferenceListeners = new Set<() => void>();

export function subscribeScentPreference(listener: () => void) {
  preferenceListeners.add(listener);
  if (typeof window !== "undefined") window.addEventListener("storage", listener);
  return () => {
    preferenceListeners.delete(listener);
    if (typeof window !== "undefined") window.removeEventListener("storage", listener);
  };
}

export function scentPreferenceSnapshot() {
  try {
    const raw = localStorage.getItem(SCENT_PREFERENCE_KEY);
    markScentPreferenceState(Boolean(parseScentPreference(JSON.parse(raw || "null"))));
    if (typeof document !== "undefined") document.documentElement.setAttribute("data-scent-hydrated", "1");
    return raw;
  } catch {
    markScentPreferenceState(false);
    return null;
  }
}

export function readStoredPreference(): ScentPreference | null {
  try {
    return parseScentPreference(JSON.parse(scentPreferenceSnapshot() || "null"));
  } catch {
    return null;
  }
}

export function markScentPreferenceState(saved: boolean) {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-scent-pref", saved ? "saved" : "ask");
}

export function writeStoredPreference(preference: ScentPreference) {
  localStorage.setItem(SCENT_PREFERENCE_KEY, JSON.stringify(preference));
  markScentPreferenceState(true);
  preferenceListeners.forEach((listener) => listener());
}

export function productStrength(product: Pick<PublicProduct, "id" | "families" | "description">): StrengthId {
  const known = STRENGTH_BY_ID[product.id];
  if (known) return known;
  const copy = `${product.description} ${product.families.join(" ")}`.toLowerCase();
  if (/\b(loud|punchy|mesmeris|mysterious|dark|night)\b/.test(copy)) return "strong";
  return "mild";
}

export function productTastes(product: Pick<PublicProduct, "families">): TasteId[] {
  return TASTE_CHOICES.filter((choice) => choice.families.some((family) => product.families.includes(family))).map(
    (choice) => choice.id,
  );
}

function tasteOverlap(product: Pick<PublicProduct, "families">, tastes: TasteId[]) {
  const owned = new Set(productTastes(product));
  return tastes.filter((taste) => owned.has(taste)).length;
}

export function matchesPreference(product: PublicProduct, preference: ScentPreference) {
  return productStrength(product) === preference.strength && tasteOverlap(product, preference.tastes) > 0;
}

function closeness(product: PublicProduct, preference: ScentPreference) {
  const taste = tasteOverlap(product, preference.tastes);
  const strength = productStrength(product) === preference.strength ? 2 : 0;
  return taste * 3 + strength;
}

export function filterByPreference(products: PublicProduct[], preference: ScentPreference) {
  const exact = products.filter((product) => matchesPreference(product, preference));
  if (exact.length) return { products: exact, closest: false };
  const ranked = [...products]
    .map((product) => ({ product, score: closeness(product, preference) }))
    .sort((left, right) => right.score - left.score || left.product.position - right.product.position);
  const closest = ranked.filter((entry) => entry.score > 0).slice(0, 3).map((entry) => entry.product);
  return { products: closest.length ? closest : ranked.slice(0, 3).map((entry) => entry.product), closest: true };
}

export function preferenceSummary(preference: ScentPreference) {
  const strength = STRENGTH_CHOICES.find((choice) => choice.id === preference.strength)?.label ?? preference.strength;
  const tastes = preference.tastes
    .map((id) => TASTE_CHOICES.find((choice) => choice.id === id)?.label ?? id)
    .join(", ");
  return `${strength} · ${tastes}`;
}
