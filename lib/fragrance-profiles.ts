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
  "ZEST Classic: Fresh, crisp and energetic.",
  "BLOOM Classic: Sweet, floral and elegant.",
  "STILL Classic: Exotic, warm and sophisticated.",
] as const;

export const discoverClosing = ["Find your fragrance. Make your presence unforgettable.", "AURA", "BE REMEMBERED."] as const;

export const fragranceProfiles: readonly FragranceProfile[] = [
  {
    slug: "aura-zest",
    index: "01. AURA ZEST, CLASSIC EDITION",
    notes: "FRESH · CITRUS · AROMATIC",
    tagline: "ENERGISE YOUR PRESENCE.",
    paragraphs: [
      "Imagine the refreshing feeling of stepping into a beautiful garden on a bright morning. ZEST opens with lively, lemony freshness, followed by soothing aromatic lavender and a smooth, warm sandalwood finish.",
      "It smells crisp, refreshing, energetic and effortlessly clean. Perfect for someone who loves fresh fragrances that make them feel awake, confident and refreshed. This is the Classic Edition — part of the Classic range with Bloom and Still. The Enhanced Edition is coming soon.",
    ],
    love: "You'll love ZEST if you enjoy: Fresh citrus, clean aromatic scents and refreshing everyday fragrances.",
    personality: "Your personality: Energetic, vibrant and refreshing.",
    spray: "One spray is enough to scent you and last for hours.",
  },
  {
    slug: "aura-bloom",
    index: "02. AURA BLOOM, CLASSIC EDITION",
    notes: "SWEET · FLORAL · ELEGANT",
    tagline: "BLOOM FOREVER.",
    paragraphs: [
      "A beautiful bouquet of flowers transformed into a soft, luxurious fragrance. BLOOM brings together the creamy sweetness of mogra, the rich floral character of jasmine and the delicate elegance of rose, rounded off with warm sandalwood.",
      "It smells sweet, graceful, romantic and beautifully floral without being simply sugary. A fragrance for someone who loves the richness and beauty of flowers. This is the Classic Edition — part of the Classic range with Zest and Still.",
    ],
    love: "You'll love BLOOM if you enjoy: Jasmine, roses, sweet white florals and elegant floral fragrances.",
    personality: "Your personality: Graceful, expressive and elegant.",
    spray: "One spray is enough to mesmerise you with its sweet, floral scent and relax you.",
  },
  {
    slug: "aura-still",
    index: "03. AURA STILL, CLASSIC EDITION",
    notes: "EXOTIC · WOODY · SOPHISTICATED",
    tagline: "STAY UNFORGETTABLE.",
    paragraphs: [
      "The most distinctive personality of the collection. STILL combines the freshness of lavender and lemongrass with a rich floral heart of jasmine, mogra and rose, resting on a warm sandalwood foundation.",
      "It smells exotic, smooth, warm and sophisticated. The floral notes give it richness, while sandalwood brings depth and a refined woody character. It is designed for someone who wants something more distinctive than an ordinary fresh or floral perfume. This is the Classic Edition — part of the Classic range with Zest and Bloom.",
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
  {
    slug: "aura-zest-ice",
    index: "07. AURA ZEST ICE",
    notes: "COOL · MINTY · AROMATIC",
    tagline: "FEEL THE FRESHNESS.",
    paragraphs: [
      "A cooler take on ZEST that brings to mind crisp, refreshing air with a clean herbal feel. Icy freshness and green aromatics open the way to a smooth woody finish.",
      "It is for someone who wants Zest chilled — minty, aromatic, and composed for open air.",
    ],
    love: "You'll love ZEST ICE if you enjoy: Cool minty freshness, green aromatics and crisp everyday fragrances.",
    personality: "Your personality: Cool, minty and aromatic.",
    spray: "One spray of Zest Ice is enough to feel the freshness.",
  },
  {
    slug: "aura-ylang-mystique",
    index: "08. AURA YLANG MYSTIQUE",
    notes: "EXOTIC · FLORAL · CREAMY",
    tagline: "AN EXOTIC EXPRESSION OF ELEGANCE.",
    paragraphs: [
      "A richer, more expressive floral fragrance with Ylang Ylang as its signature. Rich florals meet creamy sweetness and elegant warmth.",
      "It is for someone who wants Mystique spoken through ylang — exotic, floral and creamy.",
    ],
    love: "You'll love YLANG MYSTIQUE if you enjoy: Ylang ylang, rich florals, creamy sweetness and elegant warmth.",
    personality: "Your personality: Exotic, floral and creamy.",
    spray: "One spray of Ylang Mystique is enough for an exotic expression of elegance.",
  },
  {
    slug: "aura-herbal-noir",
    index: "09. AURA HERBAL NOIR",
    notes: "HERBAL · WOODY · REFINED",
    tagline: "THE ART OF QUIET SOPHISTICATION.",
    paragraphs: [
      "A sophisticated aromatic fragrance built on green herbal freshness and a deeper woody character. Green, aromatic, warm and understated.",
      "It is for someone who prefers quiet sophistication over loud projection.",
    ],
    love: "You'll love HERBAL NOIR if you enjoy: Green herbal freshness, woody depth and refined aromatic fragrances.",
    personality: "Your personality: Herbal, woody and refined.",
    spray: "One spray of Herbal Noir is enough for the art of quiet sophistication.",
  },
  {
    slug: "aura-zest-enhanced",
    index: "10. AURA ZEST, ENHANCED EDITION",
    notes: "FRESH · CITRUS · HERBAL · COOL",
    tagline: "FRESHNESS, REDEFINED.",
    paragraphs: [
      "A bright, refreshing fragrance with a greener, more aromatic personality. Its crisp character comes with a cooler herbal touch and a smooth woody finish.",
      "The original ZEST stays on as the Classic Edition. This Enhanced Edition redefines the freshness without replacing what came before.",
    ],
    love: "You'll love ZEST Enhanced if you enjoy: Greener citrus, cooler herbs and a smooth woody finish.",
    personality: "Your personality: Fresh, citrus, herbal and cool.",
    spray: "One spray of Zest Enhanced is enough for freshness, redefined.",
  },
  {
    slug: "aura-ocean-mist-enhanced",
    index: "11. AURA OCEAN MIST, ENHANCED EDITION",
    notes: "AQUATIC · AIRY · COOL · LUXURIOUS",
    tagline: "THE ESSENCE OF THE ENDLESS BLUE.",
    paragraphs: [
      "A refreshing aquatic fragrance inspired by the open sea. Cool marine freshness meets an elegant floral heart and a softly sweet, warm finish.",
      "It feels breezy, clean and quietly luxurious — an Enhanced Edition beside the Ocean Mist already in the shop.",
    ],
    love: "You'll love OCEAN MIST Enhanced if you enjoy: Cool marine freshness, airy florals and quietly luxurious aquatic scents.",
    personality: "Your personality: Aquatic, airy, cool and luxurious.",
    spray: "One spray of Ocean Mist Enhanced is enough for the essence of the endless blue.",
  },
];

export function fragranceProfile(slug: string) {
  return fragranceProfiles.find((profile) => profile.slug === slug);
}
