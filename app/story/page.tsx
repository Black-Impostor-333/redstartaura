import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Our Story",
  description: "AURA is a young Indian fragrance house of 10 ml eaux de parfum. Be remembered.",
};

export default function StoryPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <p className="eyebrow text-muted">Our story</p>
      <h1 className="mt-4 font-serif text-6xl leading-[0.95] sm:text-7xl">Be remembered.</h1>
      <p className="mt-8 font-serif text-2xl italic leading-snug text-muted">A scent should outlast the room, not ask for a speech.</p>
      <div className="mt-10 space-y-6 text-lg leading-8">
        <p>
          AURA began with a practical question Reyansh kept returning to, between classes at Gurukul The School: why should a signature ask for a large bottle before you know if it belongs to you?
        </p>
        <p>
          The house is built around 10 ml eaux de parfum. Small enough for a pocket. Concentrated enough to be noticed after you leave. The Classic range — Zest for the bright hours, Bloom for the soft ones, Still for the trail that stays.
        </p>
        <p>
          AURA is a single house. There is no marketplace of other brands here. A fragrance reaches the shop only after it has been safety-checked and still feels like AURA. Still Fresh, Luxe, and Still Dark already have a place in the catalogue. They stay unlisted until they are ready.
        </p>
        <p>We are young. The standard is not.</p>
      </div>
      <p className="mt-12 text-[12px] tracking-[0.35em] text-muted">INDIA · 10 ML · EAU DE PARFUM</p>
    </article>
  );
}
