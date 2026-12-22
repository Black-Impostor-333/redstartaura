"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo } from "react";
import { TrustBadges } from "@/components/trust-badges";
import { useShop } from "@/components/shop-context";
import { formatInr } from "@/lib/format";
import { ATELIER_OFFER, quantityOffer } from "@/lib/pricing";
import { lineUnitPrice } from "@/lib/premium-bottle";

export function StickyBagBar() {
  const shop = useShop();
  const path = usePathname();
  const hidden = path.startsWith("/admin") || path.startsWith("/checkout");

  const summary = useMemo(() => {
    const rows = shop.cart
      .map((line) => {
        const product = shop.products.find((item) => item.id === line.productId);
        const size = product?.sizes.find((item) => item.id === line.sizeId);
        if (!product || !size) return null;
        return { line, size };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));
    const subtotal = rows.reduce((sum, row) => sum + lineUnitPrice(row.size.priceInr, row.line.premiumBottle) * row.line.qty, 0);
    const units = rows.reduce((sum, row) => sum + row.line.qty, 0);
    const quantity = quantityOffer(units);
    const payable = Math.max(0, subtotal - quantity.discount);
    return { subtotal, units, quantity, payable };
  }, [shop.cart, shop.products]);

  const visible = !hidden && shop.cartCount > 0;
  const atelier = shop.offers.find((offer) => offer.code.toUpperCase() === ATELIER_OFFER.code) ?? ATELIER_OFFER;
  const remaining = Math.max(0, atelier.minSubtotal - summary.subtotal);
  const progress = atelier.minSubtotal > 0 ? Math.min(100, Math.round((summary.subtotal / atelier.minSubtotal) * 100)) : 100;

  useEffect(() => {
    document.body.dataset.bagBar = visible ? "1" : "0";
    return () => {
      document.body.dataset.bagBar = "0";
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="sticky-bag" role="region" aria-label="Bag summary">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-[0.16em] text-silver sm:text-[11px] sm:tracking-[0.18em]">
              Bag · {shop.cartCount} {shop.cartCount === 1 ? "bottle" : "bottles"}
            </p>
            <p className="font-serif text-xl tabular-nums text-ice sm:text-2xl">{formatInr(summary.payable)}</p>
          </div>
          <Link href="/cart" className="sticky-bag-link">
            View bag
          </Link>
          <Link href="/checkout" className="sticky-bag-cta">
            Checkout
          </Link>
        </div>
        <div>
          <div className="h-1 overflow-hidden bg-white/15">
            <div className="h-full bg-gold transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1.5 text-[11px] leading-4 text-silver">
            {summary.quantity.discount > 0 ? `${summary.quantity.label} ` : "Select three, save ₹30. Select six, save ₹60. "}
            {remaining > 0
              ? `Add ${formatInr(remaining)} more for ${atelier.code}: ${atelier.label}.`
              : `${atelier.code} is ready at checkout: ${atelier.label}.`}{" "}
            Code REMEMBERED: Ten percent off the house.
          </p>
        </div>
        <div className="hidden sm:block">
          <TrustBadges tone="dark" />
        </div>
      </div>
    </div>
  );
}
