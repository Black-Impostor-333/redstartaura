import Link from "next/link";
import { ProductImage } from "@/components/product-image";
import { formatInr } from "@/lib/format";
import { isComingSoon, primarySize } from "@/lib/pricing";
import { bottleSaleSaving } from "@/lib/temporary-sale";
import type { PublicProduct } from "@/lib/types";

export function ProductCard({ product }: { product: PublicProduct }) {
  const soon = isComingSoon(product);
  const size = primarySize(product);
  const saving = soon ? null : bottleSaleSaving(product.id);
  return (
    <article>
      <Link href={`/product/${product.slug}`} className="group block">
        <div className="relative aspect-[3/4] overflow-hidden bg-white">
          <ProductImage src={product.image} alt={product.imageAlt} sizes="(min-width: 1024px) 30vw, 100vw" />
          {soon ? (
            <span className="absolute left-3 top-3 bg-navy px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-ice">Coming soon</span>
          ) : saving ? (
            <span className="absolute left-3 top-3 bg-navy px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-ice">Save ₹{saving.saveInr}</span>
          ) : null}
        </div>
        <div className="mt-5 flex items-baseline justify-between gap-4">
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
      </Link>
    </article>
  );
}
