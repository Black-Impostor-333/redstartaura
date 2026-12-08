import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FragranceProfile } from "@/components/fragrance-profile";
import { PerfumeCare } from "@/components/perfume-care";
import { ProductImage } from "@/components/product-image";
import { PurchasePanel } from "@/components/purchase-panel";
import { publicCatalog } from "@/lib/server/commerce";
import { isComingSoon, isShopVisible, primarySize } from "@/lib/pricing";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  const { products } = await publicCatalog();
  return products.find((product) => product.slug === slug && isShopVisible(product)) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = await load((await params).slug);
  if (!product) return { title: "Fragrance" };
  return {
    title: product.name,
    description: product.description,
    openGraph: { images: [product.image] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const product = await load((await params).slug);
  if (!product) notFound();
  const soon = isComingSoon(product);
  const size = primarySize(product);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.image,
    brand: { "@type": "Brand", name: "AURA" },
    sku: size.sku,
    ...(soon
      ? {}
      : {
          offers: {
            "@type": "Offer",
            priceCurrency: "INR",
            price: size.priceInr,
            availability: size.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          },
        }),
  };

  return (
    <article className="mx-auto grid max-w-6xl gap-12 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="space-y-4">
        <div className="relative aspect-[3/4] bg-white">
          <ProductImage src={product.image} alt={product.imageAlt} priority sizes="(min-width: 1024px) 45vw, 100vw" />
          {soon ? (
            <span className="absolute left-3 top-3 bg-navy px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-ice">Coming soon</span>
          ) : null}
        </div>
        <div className="grid grid-cols-3 gap-3 border border-line bg-paper p-4 text-center">
          {(["top", "heart", "base"] as const).map((tier) => (
            <div key={tier}>
              <p className="eyebrow text-muted">{tier}</p>
              <p className="mt-2 text-sm leading-5">{product.notes[tier].join(", ")}</p>
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className="eyebrow text-muted">{product.families.join(" · ")}</p>
        <h1 className="mt-3 font-serif text-6xl leading-none">{product.name}</h1>
        <p className="mt-4 font-serif text-2xl italic text-muted">{product.tagline}</p>
        <p className="mt-6 max-w-xl text-lg leading-8">{product.description}</p>
        <p className="mt-4 max-w-xl text-sm leading-6 text-muted">{product.story}</p>
        <FragranceProfile slug={product.slug} />
        {soon ? null : <PerfumeCare slug={product.slug} />}
        <div className="mt-8">
          {soon ? (
            <div className="border border-line bg-paper p-6">
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Coming soon</p>
              <p className="mt-3 font-serif text-3xl">Price coming soon</p>
              <p className="mt-3 text-sm leading-6 text-muted">
                {product.epithet} is ready to meet — the bottle and the price open for purchase once the house lists it.
              </p>
              <p className="mt-3 text-sm leading-6 text-muted">{size.label} · Eau de Parfum</p>
            </div>
          ) : (
            <PurchasePanel product={product} />
          )}
        </div>
        <div className="mt-10 space-y-3">
          <details className="border-t border-line py-4" open>
            <summary className="cursor-pointer text-[11px] uppercase tracking-[0.18em]">Fragrance</summary>
            <p className="mt-3 text-sm leading-6 text-muted">
              {product.notes.top.join(", ")} at the open. {product.notes.heart.join(", ")} at the heart. {product.notes.base.join(", ")} at the base.
            </p>
          </details>
          <details className="border-t border-line py-4">
            <summary className="cursor-pointer text-[11px] uppercase tracking-[0.18em]">Safety</summary>
            <p className="mt-3 text-sm leading-6 text-muted">{product.safety}</p>
            <p className="mt-3 text-sm leading-6 text-muted">The full ingredient list is printed on the carton. Formula details are not published on the site.</p>
          </details>
          <details className="border-t border-line py-4">
            <summary className="cursor-pointer text-[11px] uppercase tracking-[0.18em]">Shipping</summary>
            <p className="mt-3 text-sm leading-6 text-muted">
              Prepaid orders ship across India. Shipping is calculated at checkout from your pincode, with Delhivery Express and Surface when both are available. The check above uses Delhivery when it is connected, and a preview courier until then. Express is usually about two to three working days; Surface about three to five. The bottle travels upright, capped, and boxed.
            </p>
          </details>
        </div>
      </div>
    </article>
  );
}
