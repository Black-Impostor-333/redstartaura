"use client";

import Link from "next/link";
import { FindYourScent } from "@/components/find-your-scent";
import { OfferStrip } from "@/components/offer-strip";
import { ProductCard } from "@/components/product-card";
import { ScentPreferenceBar, ScentPreferenceQuiz, useScentPreference } from "@/components/scent-preference";
import { filterByPreference } from "@/lib/scent-preference";
import type { PublicProduct } from "@/lib/types";

function ClosestNote({ show }: { show: boolean }) {
  if (!show) return null;
  return <p className="mt-4 text-sm text-muted">No bottle matches both answers exactly. These are the closest from the house.</p>;
}

function ProductGrid({ products }: { products: PublicProduct[] }) {
  if (!products.length) return null;
  return (
    <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export function HomePreferredListings({ listed, soon }: { listed: PublicProduct[]; soon: PublicProduct[] }) {
  const scent = useScentPreference();
  const listedMatch = scent.preference ? filterByPreference(listed, scent.preference) : null;
  const soonMatch = scent.preference ? filterByPreference(soon, scent.preference) : null;

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
        {!scent.ready ? <p className="text-sm text-muted">Opening the scent questions…</p> : null}
        {scent.ready && (!scent.preference || scent.editing) ? (
          <ScentPreferenceQuiz
            preference={scent.preference}
            onSave={scent.save}
            onCancel={scent.preference ? () => scent.setEditing(false) : undefined}
          />
        ) : null}
        {scent.preference && !scent.editing ? <ScentPreferenceBar preference={scent.preference} onChange={() => scent.setEditing(true)} /> : null}
      </div>
      {scent.preference && !scent.editing ? (
        <>
          <FindYourScent preference={scent.preference} />
          <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="flex items-end justify-between gap-6">
              <div>
                <p className="eyebrow text-muted">The collection</p>
                <h2 className="mt-3 font-serif text-5xl">Now in the house</h2>
              </div>
              <Link href="/shop" className="hidden text-[11px] uppercase tracking-[0.2em] text-muted sm:inline">
                View all
              </Link>
            </div>
            <div className="mt-6">
              <OfferStrip />
            </div>
            <ClosestNote show={Boolean(listedMatch?.closest)} />
            <ProductGrid products={listedMatch?.products ?? []} />
            {soon.length ? (
              <div className="mt-20">
                <p className="eyebrow text-muted">Next from the house</p>
                <h2 className="mt-3 font-serif text-4xl">Coming soon</h2>
                <ClosestNote show={Boolean(soonMatch?.closest)} />
                <ProductGrid products={soonMatch?.products ?? []} />
              </div>
            ) : null}
          </section>
        </>
      ) : null}
    </>
  );
}

export function ShopPreferredListings({
  listed,
  soon,
  family,
}: {
  listed: PublicProduct[];
  soon: PublicProduct[];
  family: string;
}) {
  const scent = useScentPreference();
  const familyListed = family ? listed.filter((product) => product.families.includes(family)) : listed;
  const listedMatch = scent.preference ? filterByPreference(familyListed, scent.preference) : null;
  const soonMatch = scent.preference ? filterByPreference(soon, scent.preference) : null;

  return (
    <>
      <div className="mt-8">
        {!scent.ready ? <p className="text-sm text-muted">Opening the scent questions…</p> : null}
        {scent.ready && (!scent.preference || scent.editing) ? (
          <ScentPreferenceQuiz
            preference={scent.preference}
            onSave={scent.save}
            onCancel={scent.preference ? () => scent.setEditing(false) : undefined}
          />
        ) : null}
        {scent.preference && !scent.editing ? <ScentPreferenceBar preference={scent.preference} onChange={() => scent.setEditing(true)} /> : null}
      </div>
      {scent.preference && !scent.editing ? (
        <>
          {listedMatch?.products.length ? (
            <>
              <ClosestNote show={Boolean(listedMatch.closest)} />
              <ProductGrid products={listedMatch.products} />
            </>
          ) : (
            <p className="mt-16 text-muted">Nothing in that family is listed right now.</p>
          )}
          {!family && soon.length ? (
            <section className="mt-20">
              <p className="eyebrow text-muted">Next from the house</p>
              <h2 className="mt-3 font-serif text-4xl">Coming soon</h2>
              <ClosestNote show={Boolean(soonMatch?.closest)} />
              <ProductGrid products={soonMatch?.products ?? []} />
            </section>
          ) : null}
        </>
      ) : null}
    </>
  );
}
