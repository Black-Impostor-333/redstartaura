import type { Metadata } from "next";
import Link from "next/link";
import { OfferStrip } from "@/components/offer-strip";
import { ProductCard } from "@/components/product-card";
import { TrustBadges } from "@/components/trust-badges";
import { publicCatalog } from "@/lib/server/commerce";
import { FAMILY_ORDER, SELECT_SAVE_OFFERS, isComingSoon, isListed } from "@/lib/pricing";
import { EVENING_SALE_INVITE, TEMPORARY_SALE_HEADLINE, isEveningSaleSeason, isTemporarySaleActive } from "@/lib/temporary-sale";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Shop",
  description: "The AURA collection. 10 ml eaux de parfum, listed only after a safety check.",
};

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ family?: string }> }) {
  const { family } = await searchParams;
  const { products } = await publicCatalog();
  const listed = products.filter(isListed);
  const soon = products.filter(isComingSoon);
  const families = FAMILY_ORDER.filter((name) => listed.some((product) => product.families.includes(name)));
  const current = family && families.includes(family) ? family : "";
  const visible = current ? listed.filter((product) => product.families.includes(current)) : listed;

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <p className="eyebrow text-muted">Eau de parfum</p>
      <h1 className="mt-3 font-serif text-6xl">The collection</h1>
      <p className="mt-4 max-w-xl text-muted">
        Classic range: Bloom, Zest, and Still. Also listed: Mystique, Exomyst, and Ocean Mist. Midnight, Zest Cool, Zester, Still
        Exocool, Zest Ice, Ylang Mystique, Herbal Noir, Zest Enhanced, and Ocean Mist Enhanced are coming soon.
        {isTemporarySaleActive()
          ? ` ${TEMPORARY_SALE_HEADLINE} Zest save ₹20, Still save ₹10, Mystique and Exomyst save ₹20, Ocean Mist save ₹30.`
          : isEveningSaleSeason()
            ? ` ${EVENING_SALE_INVITE}`
            : ""}
      </p>
      <p className="mt-3 max-w-xl text-sm text-muted">
        {SELECT_SAVE_OFFERS.map((offer) => offer.label).join(" ")} These offers stay on. The better offer applies once.
      </p>
      <div className="mt-6">
        <OfferStrip />
      </div>
      <div className="mt-5">
        <TrustBadges />
      </div>
      <div className="mt-8 flex flex-wrap gap-2" aria-label="Scent families">
        <Link href="/shop" className={`family-chip ${current ? "" : "is-active"}`} aria-current={current ? undefined : "page"}>
          All
        </Link>
        {families.map((name) => (
          <Link
            key={name}
            href={`/shop?family=${encodeURIComponent(name)}`}
            className={`family-chip ${current === name ? "is-active" : ""}`}
            aria-current={current === name ? "page" : undefined}
          >
            {name}
          </Link>
        ))}
      </div>
      {visible.length ? (
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <p className="mt-16 text-muted">Nothing in that family is listed right now.</p>
      )}
      {!current && soon.length ? (
        <section className="mt-20">
          <p className="eyebrow text-muted">Next from the house</p>
          <h2 className="mt-3 font-serif text-4xl">Coming soon</h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {soon.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
