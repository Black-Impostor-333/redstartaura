"use client";

import Link from "next/link";
import { HouseOffers } from "@/components/house-offers";
import { Button } from "@/components/ui";
import { useShop } from "@/components/shop-context";
import { formatInr } from "@/lib/format";
import { SELECT_SAVE_OFFERS, primarySize, quantityOffer } from "@/lib/pricing";
import { PREMIUM_BOTTLE_LABEL, cartLineKey, lineUnitPrice, sizeLabelWithPremium } from "@/lib/premium-bottle";
import { REMEMBERED_REPEAT_MESSAGE } from "@/lib/remembered";

export function CartView() {
  const shop = useShop();
  const rows = shop.cart
    .map((line) => {
      const product = shop.products.find((item) => item.id === line.productId);
      const size = product?.sizes.find((item) => item.id === line.sizeId);
      if (!product || !size) return null;
      return { line, product, size };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));
  const subtotal = rows.reduce((sum, row) => sum + lineUnitPrice(row.size.priceInr, row.line.premiumBottle) * row.line.qty, 0);
  const units = rows.reduce((sum, row) => sum + row.line.qty, 0);
  const quantity = quantityOffer(units);
  const payable = Math.max(0, subtotal - quantity.discount);

  if (!rows.length) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-serif text-6xl">Your bag is empty.</h1>
        <p className="mt-4 text-muted">The collection is short on purpose.</p>
        <Link href="/shop" className="mt-8 inline-flex min-h-11 items-center bg-navy px-5 text-[11px] uppercase tracking-[0.22em] text-ice">
          Explore the collection
        </Link>
        <HouseOffers offers={shop.offers} showRememberedRule className="mt-10 text-left" />
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.4fr_0.8fr]">
      <div>
        <h1 className="font-serif text-6xl">Bag</h1>
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {rows.map(({ line, product, size }) => {
            const unit = lineUnitPrice(size.priceInr, line.premiumBottle);
            return (
              <li key={cartLineKey(line)} className="flex gap-4 py-6">
                <div>
                  <Link href={`/product/${product.slug}`} className="font-serif text-3xl">
                    {product.name}
                  </Link>
                  <p className="mt-1 text-sm text-muted">
                    {sizeLabelWithPremium(size.label, line.premiumBottle)} · {formatInr(unit)}
                  </p>
                  {line.premiumBottle ? <p className="mt-1 text-xs text-muted">{PREMIUM_BOTTLE_LABEL}: square, sleek finish</p> : null}
                  <div className="mt-4 flex items-center gap-3">
                    <label className="sr-only" htmlFor={`qty-${cartLineKey(line)}`}>
                      Quantity for {product.name}
                    </label>
                    <input
                      id={`qty-${cartLineKey(line)}`}
                      type="number"
                      min={1}
                      max={Math.min(5, size.stock)}
                      value={line.qty}
                      onChange={(event) => shop.setQty(line, Math.max(1, Math.min(5, Number(event.target.value) || 1)))}
                      className="h-11 w-16 border border-line bg-white px-2"
                    />
                    <button type="button" className="text-[11px] uppercase tracking-[0.16em] text-muted" onClick={() => shop.removeLine(line)}>
                      Remove
                    </button>
                  </div>
                  {line.qty > size.stock ? <p className="mt-2 text-sm text-red-800">Only {size.stock} left.</p> : null}
                </div>
                <p className="ml-auto text-sm tabular-nums">{formatInr(unit * line.qty)}</p>
              </li>
            );
          })}
        </ul>
      </div>
      <aside className="h-fit border border-line bg-paper p-6">
        <HouseOffers offers={shop.offers} showRememberedRule className="mb-6" />
        <p className="eyebrow text-muted">Summary</p>
        <p className="mt-4 flex justify-between text-sm">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatInr(subtotal)}</span>
        </p>
        {quantity.discount > 0 ? (
          <p className="mt-2 flex justify-between gap-4 text-sm text-muted">
            <span>{quantity.label}</span>
            <span className="shrink-0 whitespace-nowrap tabular-nums">−{formatInr(quantity.discount)}</span>
          </p>
        ) : null}
        <p className="mt-2 flex justify-between text-sm">
          <span>To pay before shipping</span>
          <span className="tabular-nums">{formatInr(payable)}</span>
        </p>
        <p className="mt-3 text-sm leading-6 text-muted">Shipping calculated at checkout.</p>
        <p className="mt-4 text-[11px] uppercase tracking-[0.18em] text-muted">Offers</p>
        {SELECT_SAVE_OFFERS.map((offer) => (
          <p key={offer.units} className="mt-2 text-sm text-muted">
            {offer.label}
          </p>
        ))}
        {shop.offers.map((offer) => (
          <p key={offer.code} className="mt-3 text-sm text-muted">
            Code {offer.code}: {offer.label}.{offer.code.toUpperCase() === "REMEMBERED" ? ` ${REMEMBERED_REPEAT_MESSAGE}` : ""}
          </p>
        ))}
        <Link href="/checkout" className="mt-6 flex min-h-11 items-center justify-center bg-navy px-5 text-[11px] uppercase tracking-[0.22em] text-ice">
          Checkout
        </Link>
        <Button variant="ghost" className="mt-2 w-full" onClick={() => rows.forEach((row) => shop.removeLine(row.line))}>
          Clear bag
        </Button>
        <p className="mt-4 text-xs text-muted">From {formatInr(primarySize(rows[0].product).priceInr)} a bottle. Prices are confirmed for the fragrances in the shop.</p>
      </aside>
    </div>
  );
}
