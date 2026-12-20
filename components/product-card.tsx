import Link from "next/link";
import { AddToBagButton } from "@/components/add-to-bag-button";
import { ProductImage } from "@/components/product-image";
import { formatInr } from "@/lib/format";
import { isComingSoon, primarySize } from "@/lib/pricing";
import { bottleSaleSaving } from "@/lib/temporary-sale";
import type { PublicProduct } from "@/lib/types";

export function ProductCard({ product }: { product: PublicProduct }) {
  const soon = isComingSoon(product);
  const size = primarySize(product);
  const saving = soon ? null : bottleSaleSaving(product.id);
  const notes = [...product.notes.top, ...product.notes.heart].slice(0, 3);
  return (
    <article className="product-card">
      <Link href={`/product/${product.slug}`} className="group block">
        <div className="product-photo relative aspect-[3/4] overflow-hidden bg-white">
          <ProductImage src={product.image} alt={product.imageAlt} sizes="(min-width: 1024px) 30vw, 100vw" />
          {soon ? (
            <span className="absolute left-3 top-3 bg-navy px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-ice">Coming soon</span>
          ) : saving ? (
            <span className="absolute left-3 top-3 bg-navy px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-ice">Save ₹{saving.saveInr}</span>
          ) : null}
        </div>
        <div className="px-4 pt-5">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-serif text-3xl tracking-tight">{product.epithet}</h3>
            <p className="text-sm tabular-nums">
              {soon ? (
                "Price coming soon"
              ) : saving ? (
                <>
                  <span className="mr-2 text-muted line-through">{formatInr(saving.regularInr)}</span>
                  {formatInr(size.priceInr)}
                </>
              ) : (
                formatInr(size.priceInr)
              )}
            </p>
          </div>
          <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-muted">{product.families.join(" · ")}</p>
          <p className="mt-2 text-sm text-muted">{soon ? product.tagline : saving ? saving.label : `${size.label} · Eau de Parfum`}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {notes.map((note) => (
              <span key={note} className="note-tag">
                {note}
              </span>
            ))}
          </div>
        </div>
      </Link>
      {soon ? null : (
        <div className="px-4 pt-4 pb-4">
          <AddToBagButton product={product} className="w-full" />
        </div>
      )}
      {soon ? <div className="pb-4" /> : null}
    </article>
  );
}
