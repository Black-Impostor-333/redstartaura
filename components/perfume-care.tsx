export const perfumeLongevity =
  "Worn on skin, these perfumes are long-lasting. They typically last up to 12 hours, and they can go on for as long as 24.";

export const perfumeBatches =
  "They are handmade in small batches. The strength may vary slightly from batch to batch. We read each of our customer feedbacks and improve our products accordingly. Each batch is better than the previous one, and different.";

export const stillOnSkin = "A scent evolves on skin over time. Still turns sweeter as the hours pass.";

export const zestOnSkin =
  "A scent evolves on skin over time. Zest opens citrusy and, in some batches, drifts toward woody and sweet after a while, while staying fresh and refreshing.";

const house = new Set(["aura-zest", "aura-bloom", "aura-still"]);

export function PerfumeCare({ slug }: { slug: string }) {
  if (!house.has(slug)) return null;
  const onSkin = slug === "aura-still" ? stillOnSkin : slug === "aura-zest" ? zestOnSkin : "";
  return (
    <section className="mt-8 max-w-xl border-t border-line pt-6">
      <h2 className="font-serif text-3xl">About our perfumes</h2>
      <p className="mt-3 text-sm leading-6 text-muted">{perfumeLongevity}</p>
      <p className="mt-3 text-sm leading-6 text-muted">{perfumeBatches}</p>
      {onSkin ? <p className="mt-3 text-sm leading-6 text-muted">{onSkin}</p> : null}
    </section>
  );
}
