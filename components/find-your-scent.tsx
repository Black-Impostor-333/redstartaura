"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AddToBagButton } from "@/components/add-to-bag-button";
import { ProductImage } from "@/components/product-image";
import { useShop } from "@/components/shop-context";
import { formatInr } from "@/lib/format";
import { isListed, primarySize } from "@/lib/pricing";
import { SCENT_MOODS, type ScentMoodId } from "@/lib/scent-matcher";
import { filterByPreference, type ScentPreference } from "@/lib/scent-preference";
import { bottleSaleSaving } from "@/lib/temporary-sale";

export function FindYourScent({ preference }: { preference?: ScentPreference }) {
  const shop = useShop();
  const [mood, setMood] = useState<ScentMoodId>("fresh-citrus");
  const selected = SCENT_MOODS.find((entry) => entry.id === mood) ?? SCENT_MOODS[0];
  const { matches, hint } = useMemo(() => {
    const listed = shop.products.filter(isListed);
    const moodMatches = selected.productIds
      .map((id) => listed.find((product) => product.id === id))
      .filter((product): product is NonNullable<typeof product> => Boolean(product));
    if (!preference) return { matches: moodMatches, hint: selected.hint };
    const preferred = filterByPreference(listed, preference).products;
    const overlap = moodMatches.filter((product) => preferred.some((entry) => entry.id === product.id));
    if (overlap.length) return { matches: overlap, hint: selected.hint };
    return { matches: preferred, hint: "These bottles match the scent answers above." };
  }, [preference, selected, shop.products]);

  return (
    <section id="find-your-scent" className="border-y border-line bg-paper">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <p className="eyebrow text-gold">Find your scent</p>
        <h2 className="mt-3 max-w-xl font-serif text-5xl leading-none">Choose a mood. Meet the bottle.</h2>
        <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
          Each mood maps to listed AURA eaux de parfum already in the shop. Add a match to the bag in one tap.
        </p>
        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Scent moods">
          {SCENT_MOODS.map((entry) => {
            const active = entry.id === mood;
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`mood-chip ${active ? "is-active" : ""}`}
                onClick={() => setMood(entry.id)}
              >
                {entry.label}
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-sm text-muted">{hint}</p>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map((product) => {
            const size = primarySize(product);
            const saving = bottleSaleSaving(product.id);
            return (
              <article key={product.id} className="scent-match">
                <Link href={`/product/${product.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-white">
                  <ProductImage src={product.image} alt={product.imageAlt} sizes="(min-width: 1024px) 30vw, 100vw" />
                </Link>
                <div className="p-5">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-muted">{product.families.join(" · ")}</p>
                  <h3 className="mt-2 font-serif text-3xl leading-none">{product.epithet}</h3>
                  <p className="mt-2 text-sm italic text-muted">{product.tagline}</p>
                  <p className="mt-3 text-sm tabular-nums">
                    {saving ? (
                      <>
                        <span className="mr-2 text-muted line-through">{formatInr(saving.regularInr)}</span>
                        {formatInr(size.priceInr)}
                      </>
                    ) : (
                      formatInr(size.priceInr)
                    )}
                    <span className="text-muted"> · {size.label}</span>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {product.notes.top.slice(0, 3).map((note) => (
                      <span key={note} className="note-tag">
                        {note}
                      </span>
                    ))}
                  </div>
                  <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                    <AddToBagButton product={product} className="flex-1" />
                    <Link href={`/product/${product.slug}`} className="view-bottle-link">
                      View bottle
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
