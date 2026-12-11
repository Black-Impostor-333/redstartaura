export type FragranceProfile = {
  slug: string;
  index: string;
  notes: string;
  tagline: string;
  paragraphs: readonly [string, string];
  love: string;
  personality: string;
  spray: string;
};

export const discoverTitle = "DISCOVER YOUR AURA";

export const discoverIntro = "Three fragrances. Three personalities. Which one is yours?";

export const comparisonTitle = "WHICH AURA ARE YOU?";

export const comparisonLines = [
  "ZEST: Fresh, crisp and energetic.",
  "BLOOM: Sweet, floral and elegant.",
  "STILL: Exotic, warm and sophisticated.",
] as const;

export const discoverClosing = ["Find your fragrance. Make your presence unforgettable.", "AURA", "BE REMEMBERED."] as const;

export const fragranceProfiles: readonly FragranceProfile[] = [
  {
    slug: "aura-zest",
    index: "01. AURA ZEST",
    notes: "FRESH · CITRUS · AROMATIC",
    tagline: "ENERGISE YOUR PRESENCE.",
    paragraphs: [
      "Imagine the refreshing feeling of stepping into a beautiful garden on a bright morning. ZEST opens with lively, lemony freshness, followed by soothing aromatic lavender and a smooth, warm sandalwood finish.",
      "It smells crisp, refreshing, energetic and effortlessly clean. Perfect for someone who loves fresh fragrances that make them feel awake, confident and refreshed.",
    ],
    love: "You'll love ZEST if you enjoy: Fresh citrus, clean aromatic scents and refreshing everyday fragrances.",
    personality: "Your personality: Energetic, vibrant and refreshing.",
    spray: "One spray is enough to scent you and last for hours.",
  },
  {
    slug: "aura-bloom",
    index: "02. AURA BLOOM",
    notes: "SWEET · FLORAL · ELEGANT",
    tagline: "BLOOM FOREVER.",
    paragraphs: [
      "A beautiful bouquet of flowers transformed into a soft, luxurious fragrance. BLOOM brings together the creamy sweetness of mogra, the rich floral character of jasmine and the delicate elegance of rose, rounded off with warm sandalwood.",
      "It smells sweet, graceful, romantic and beautifully floral without being simply sugary. A fragrance for someone who loves the richness and beauty of flowers.",
    ],
    love: "You'll love BLOOM if you enjoy: Jasmine, roses, sweet white florals and elegant floral fragrances.",
    personality: "Your personality: Graceful, expressive and elegant.",
    spray: "One spray is enough to mesmerise you with its sweet, floral scent and relax you.",
  },
  {
    slug: "aura-still",
    index: "03. AURA STILL",
    notes: "EXOTIC · WOODY · SOPHISTICATED",
    tagline: "STAY UNFORGETTABLE.",
    paragraphs: [
      "The most distinctive personality of the collection. STILL combines the freshness of lavender and lemongrass with a rich floral heart of jasmine, mogra and rose, resting on a warm sandalwood foundation.",
      "It smells exotic, smooth, warm and sophisticated. The floral notes give it richness, while sandalwood brings depth and a refined woody character. It is designed for someone who wants something more distinctive than an ordinary fresh or floral perfume.",
    ],
    love: "You'll love STILL if you enjoy: Exotic florals, warm woods, sophisticated fragrances and a balanced floral-woody character.",
    personality: "Your personality: Confident, distinctive and sophisticated.",
    spray: "One spray is enough to last about a day and reveal its exotic character.",
  },
  {
    slug: "aura-mystique",
    index: "04. AURA MYSTIQUE",
    notes: "MYSTERIOUS · EXOTIC · INTRIGUING · REFINED",
    tagline: "AN ENIGMA IN EVERY NOTE.",
    paragraphs: [
      "An intriguing fragrance that explores the deeper, more mysterious side of exotic perfumery. MYSTIQUE is exotic and mysterious from the very beginning — the moment it is sprayed — distinctive, captivating, and already deep.",
      "It is composed for someone who finds beauty in the unexplored. Where Exomyst becomes exotic and mysterious with time, Mystique holds that character from the first spray.",
    ],
    love: "You'll love MYSTIQUE if you enjoy: Mysterious, exotic, intriguing and refined fragrances that announce themselves immediately.",
    personality: "Your personality: Mysterious, exotic, intriguing and refined.",
    spray: "One spray of Mystique is enough to mesmerise anyone.",
  },
  {
    slug: "aura-exomyst",
    index: "05. AURA EXOMYST",
    notes: "MYSTERIOUS · WOODY · ELEGANT · SOPHISTICATED",
    tagline: "MYSTERY IN EVERY NOTE.",
    paragraphs: [
      "An evocative fragrance that brings together warmth, depth and quiet sophistication. EXOMYST changes on skin with the passage of time — it becomes exotic and mysterious as the hours unfold, creating an atmosphere that feels timeless and intriguing.",
      "It is for those who leave an impression without saying a word. Mystique is exotic and mysterious from the first spray; Exomyst arrives there as it settles, asking how that smell is coming.",
    ],
    love: "You'll love EXOMYST if you enjoy: Mysterious, woody, elegant fragrances that deepen and intrigue over time.",
    personality: "Your personality: Mysterious, woody, elegant and sophisticated.",
    spray: "One spray of Exomyst is enough to get you thinking: how is that smell coming?",
  },
  {
    slug: "aura-ocean-mist",
    index: "06. AURA OCEAN MIST",
    notes: "AQUATIC · FRESH · COOL · ELEGANT · LUXURIOUS",
    tagline: "THE ESSENCE OF THE ENDLESS BLUE.",
    paragraphs: [
      "Inspired by the refreshing atmosphere of the open sea. OCEAN MIST opens with a cool aquatic impression that evokes the sea breeze, moves into a delicate floral heart that adds softness and elegance, and finishes warm, subtly sweet and sophisticated.",
      "Unlike a strongly citrusy or heavily floral perfume, it keeps ocean-inspired freshness at the centre of its identity. Its sweetness complements the freshness rather than competing with it — the feeling of standing beside a beautiful blue ocean, with cool sea air and understated luxury.",
    ],
    love: "You'll love OCEAN MIST if you enjoy: Aquatic freshness, cool sea-breeze fragrances, soft florals and peaceful luxury by the water.",
    personality: "Your personality: Aquatic, fresh, cool, elegant, sweet, luxurious and sophisticated.",
    spray: "One spray of Ocean Mist is enough to bring the endless blue close to the skin.",
  },
];

export function fragranceProfile(slug: string) {
  return fragranceProfiles.find((profile) => profile.slug === slug);
}
