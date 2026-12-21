import Image from "next/image";
import Link from "next/link";
import { DiscoverAura } from "@/components/discover-aura";
import { FindYourScent } from "@/components/find-your-scent";
import { OfferStrip } from "@/components/offer-strip";
import { ProductCard } from "@/components/product-card";
import { TrustBadges } from "@/components/trust-badges";
import { publicCatalog } from "@/lib/server/commerce";
import { SELECT_SAVE_OFFERS, isComingSoon, isListed } from "@/lib/pricing";
import { EVENING_SALE_INVITE, TEMPORARY_SALE_HEADLINE, isEveningSaleSeason, isTemporarySaleActive } from "@/lib/temporary-sale";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { content, products } = await publicCatalog();
  const listed = products.filter(isListed);
  const soon = products.filter(isComingSoon);
  return (
    <>
      <section className="hero-luxury bg-navy text-ice">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div className="rise">
            <p className="eyebrow text-silver">{content.announcement}</p>
            <div className="gold-rule mt-4" />
            {isEveningSaleSeason() ? (
              <p className="mt-3 text-sm text-silver">{isTemporarySaleActive() ? TEMPORARY_SALE_HEADLINE : EVENING_SALE_INVITE}</p>
            ) : null}
            <p className="mt-3 text-sm text-silver">{SELECT_SAVE_OFFERS.map((offer) => offer.label).join(" ")} These offers stay on.</p>
            <h1 className="mt-6 max-w-xl font-serif text-5xl leading-[0.95] font-medium tracking-tight sm:text-7xl">{content.heroLine}</h1>
            <p className="mt-6 text-[12px] tracking-[0.42em] text-silver">{content.tagline}</p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/shop" className="hero-cta inline-flex min-h-12 w-full items-center justify-center bg-ice px-6 text-[11px] uppercase tracking-[0.22em] text-navy sm:w-auto">
                {content.cta}
              </Link>
              <a href="#find-your-scent" className="inline-flex min-h-12 w-full items-center justify-center border border-silver/50 px-6 text-[11px] uppercase tracking-[0.22em] text-ice sm:w-auto">
                Find your scent
              </a>
            </div>
            <div className="mt-8">
              <TrustBadges tone="dark" />
            </div>
          </div>
          <div className="rise rise-delay hero-frame relative min-h-[320px] sm:min-h-[460px]">
            <Image
              src="/products/aura-hero.jpg"
              alt="Three AURA eaux de parfum — citrus, floral, and amber — on midnight stone"
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>
      <FindYourScent />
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
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {listed.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
        {soon.length ? (
          <div className="mt-20">
            <p className="eyebrow text-muted">Next from the house</p>
            <h2 className="mt-3 font-serif text-4xl">Coming soon</h2>
            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {soon.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        ) : null}
      </section>
      <DiscoverAura />
      <section className="border-y border-line bg-paper">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="eyebrow text-muted">The house</p>
            <h2 className="mt-3 max-w-md font-serif text-5xl leading-none">{content.storyTitle}</h2>
          </div>
          <div className="max-w-xl lg:pt-8">
            <p className="text-lg leading-8 text-ink/90">{content.storyTeaser}</p>
            <Link href="/story" className="mt-8 inline-flex text-[11px] uppercase tracking-[0.22em]">
              Our story
            </Link>
          </div>
        </div>
      </section>
      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <p className="eyebrow text-muted">Customer feedback</p>
          <h2 className="mt-3 max-w-2xl font-serif text-5xl leading-none">We read each feedback.</h2>
          <p className="mt-4 max-w-2xl text-lg leading-8">
            We read each of our customer feedbacks and improve our products accordingly. Each batch is better than the previous one, and different. Feedback from customers who have already purchased is more valuable than feedback from those who have not.
          </p>
          <Link href="/feedback" className="mt-8 inline-flex min-h-11 items-center bg-navy px-5 text-[11px] uppercase tracking-[0.22em] text-ice">
            Share feedback
          </Link>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:grid-cols-3 sm:px-6">
        {[
          ["10 ml", "Eau de parfum, sized to be worn before it is owned."],
          ["India first", "Prepaid with Razorpay. Dispatched through Delhivery."],
          ["One house", "Only safety-checked AURA fragrances are listed."],
        ].map(([title, copy]) => (
          <div key={title} className="border-t border-line pt-5">
            <h3 className="font-serif text-3xl">{title}</h3>
            <p className="mt-3 text-sm leading-6 text-muted">{copy}</p>
          </div>
        ))}
      </section>
    </>
  );
}
