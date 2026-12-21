/** Mood filters mapped only to listed AURA bottles and their catalogue families. */
export const SCENT_MOODS = [
  {
    id: "fresh-citrus",
    label: "Fresh & Citrus",
    hint: "Bright citrus, cut clean.",
    productIds: ["aura-zest"],
  },
  {
    id: "calm-soft",
    label: "Calm & Soft",
    hint: "A floral, worn softly.",
    productIds: ["aura-bloom"],
  },
  {
    id: "floral",
    label: "Floral",
    hint: "Rose, peony, and jasmine.",
    productIds: ["aura-bloom"],
  },
  {
    id: "deep-mysterious",
    label: "Deep & Mysterious",
    hint: "Woody, exotic, lingering.",
    productIds: ["aura-mystique", "aura-exomyst", "aura-still"],
  },
  {
    id: "ocean-clean",
    label: "Ocean / Clean",
    hint: "Cool sea air, kept fresh.",
    productIds: ["aura-ocean-mist"],
  },
] as const;

export type ScentMoodId = (typeof SCENT_MOODS)[number]["id"];
