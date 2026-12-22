"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { HouseOffers } from "@/components/house-offers";
import { Button, Field, Input } from "@/components/ui";
import { useShop } from "@/components/shop-context";
import { formatInr } from "@/lib/format";
import { PINCODE_FORMAT_MESSAGE, PINCODE_PATTERN } from "@/lib/india";
import { SELECT_SAVE_OFFERS, activeSizes } from "@/lib/pricing";
import { PREMIUM_BOTTLE_DETAIL, PREMIUM_BOTTLE_INR, PREMIUM_BOTTLE_LABEL, lineUnitPrice } from "@/lib/premium-bottle";
import { bottleSaleSaving, withTemporarySalePrices } from "@/lib/temporary-sale";
import type { PublicProduct, Serviceability } from "@/lib/types";

export function PurchasePanel({ product: listed }: { product: PublicProduct }) {
  const [pricedAt, setPricedAt] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setPricedAt(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const product = withTemporarySalePrices(listed, pricedAt);
  const sizes = activeSizes(product);
  const shop = useShop();
  const router = useRouter();
  const [sizeId, setSizeId] = useState(sizes[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const [premiumBottle, setPremiumBottle] = useState(false);
  const [pincode, setPincode] = useState("");
  const [service, setService] = useState<Serviceability | null>(null);
  const [checking, setChecking] = useState(false);
  const [added, setAdded] = useState(false);
  const size = sizes.find((entry) => entry.id === sizeId) ?? sizes[0];
  const unitPrice = size ? lineUnitPrice(size.priceInr, premiumBottle) : 0;
  const saving = bottleSaleSaving(product.id, pricedAt);

  if (!size) return <p>This bottle is not available.</p>;
  const soldOut = size.stock < 1;

  async function checkPin() {
    if (!PINCODE_PATTERN.test(pincode)) {
      setService({
        serviceable: false,
        pincode,
        shippingInr: 0,
        etaDays: 0,
        courier: "",
        mock: true,
        message: PINCODE_FORMAT_MESSAGE,
      });
      return;
    }
    setChecking(true);
    setService(null);
    const response = await fetch("/api/shipping/serviceability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pincode, units: qty, merchandise: unitPrice * qty }),
    });
    const data = (await response.json()) as Serviceability & { error?: string };
    setChecking(false);
    if (!response.ok) {
      setService({ serviceable: false, pincode, shippingInr: 0, etaDays: 0, courier: "", mock: true, message: data.error || "Could not check that pincode." });
      return;
    }
    setService(data);
  }

  function cartLine() {
    return { productId: product.id, sizeId: size.id, qty, premiumBottle: premiumBottle || undefined };
  }

  function buyNow() {
    sessionStorage.setItem("aura.buynow", JSON.stringify([cartLine()]));
    router.push("/checkout?mode=now");
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted">{size.label} · Eau de Parfum</p>
        <p className="mt-2 font-serif text-4xl tabular-nums">
          {saving && !premiumBottle ? <span className="mr-3 text-2xl text-muted line-through">{formatInr(saving.regularInr)}</span> : null}
          {formatInr(unitPrice)}
        </p>
        {premiumBottle ? (
          <p className="mt-2 text-sm text-muted">
            Includes {formatInr(PREMIUM_BOTTLE_INR)} for the {PREMIUM_BOTTLE_LABEL.toLowerCase()}.
          </p>
        ) : null}
        {saving ? <p className="mt-2 text-sm text-gold">{saving.label}</p> : null}
        {size.priceIsPlaceholder ? <p className="mt-2 text-sm text-gold">This price is a placeholder until it is confirmed.</p> : null}
        <p className="mt-2 text-sm text-muted">{soldOut ? "Currently unavailable" : `${size.stock} in the atelier`}</p>
        <p className="mt-2 text-sm text-muted">{SELECT_SAVE_OFFERS.map((offer) => offer.label).join(" ")}</p>
      </div>
      {sizes.length > 1 ? (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Bottle size">
          {sizes.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="radio"
              aria-checked={entry.id === size.id}
              onClick={() => setSizeId(entry.id)}
              className={`min-h-11 border px-4 text-sm ${entry.id === size.id ? "border-navy bg-navy text-ice" : "border-line bg-white"}`}
            >
              {entry.label}
            </button>
          ))}
        </div>
      ) : null}
      <label className="flex cursor-pointer items-start gap-3 border border-line bg-paper px-4 py-3">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 accent-navy"
          checked={premiumBottle}
          disabled={soldOut}
          onChange={(event) => setPremiumBottle(event.target.checked)}
        />
        <span>
          <span className="block text-[11px] uppercase tracking-[0.18em]">{PREMIUM_BOTTLE_LABEL}</span>
          <span className="mt-1 block text-sm text-muted">
            {PREMIUM_BOTTLE_DETAIL}. Adds {formatInr(PREMIUM_BOTTLE_INR)}.
          </span>
        </span>
      </label>
      <div className="flex items-center gap-3">
        <label htmlFor="qty" className="text-[11px] uppercase tracking-[0.18em] text-muted">
          Qty
        </label>
        <Input
          id="qty"
          type="number"
          min={1}
          max={Math.min(5, size.stock || 1)}
          value={qty}
          onChange={(event) => setQty(Math.max(1, Math.min(5, Number(event.target.value) || 1)))}
          className="!w-20"
          disabled={soldOut}
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          className="flex-1"
          disabled={soldOut}
          onClick={() => {
            shop.addToCart(cartLine(), product.name);
            setAdded(true);
            window.setTimeout(() => setAdded(false), 1600);
          }}
        >
          {added ? "Added to bag" : "Add to bag"}
        </Button>
        <Button variant="line" className="flex-1" disabled={soldOut} onClick={buyNow}>
          Buy now
        </Button>
      </div>
      <HouseOffers offers={shop.offers} showRememberedRule />
      <form
        className="border-t border-line pt-6"
        onSubmit={(event) => {
          event.preventDefault();
          void checkPin();
        }}
      >
        <Field label="Check delivery" htmlFor="pincode" hint="Indian pincodes. Shipping is calculated at checkout.">
          <div className="flex gap-2">
            <Input
              id="pincode"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={6}
              value={pincode}
              onChange={(event) => setPincode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="Pincode"
              aria-describedby="pin-result"
            />
            <Button type="submit" variant="line" disabled={checking || pincode.length !== 6}>
              {checking ? "Checking" : "Check"}
            </Button>
          </div>
        </Field>
        <div id="pin-result" className="mt-3 space-y-1 text-sm text-muted" aria-live="polite">
          {service ? (
            service.serviceable ? (
              service.options && service.options.length > 0 ? (
                service.options.map((option) => (
                  <p key={option.mode}>
                    {option.message} · {formatInr(option.shippingInr)}
                  </p>
                ))
              ) : (
                <p>
                  {service.message}
                  {service.shippingInr ? ` · ${formatInr(service.shippingInr)}` : ""}
                </p>
              )
            ) : (
              <p>{service.message}</p>
            )
          ) : (
            <p>Ships across India once the pincode is serviceable. Express and Surface rates show at checkout.</p>
          )}
        </div>
      </form>
    </div>
  );
}
