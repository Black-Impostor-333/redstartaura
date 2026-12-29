"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button, Field, Input, Select } from "@/components/ui";
import { useLanguage } from "@/components/language-provider";
import { useShop } from "@/components/shop-context";
import { formatInr } from "@/lib/format";
import { INDIAN_STATES, PINCODE_FORMAT_MESSAGE, PINCODE_PATTERN, isIndianMobile, normalizePhone } from "@/lib/india";
import { SELECT_SAVE_OFFERS, applyDiscount, quantityOffer } from "@/lib/pricing";
import { REMEMBERED_CODE, REMEMBERED_REPEAT_MESSAGE, rememberedStillDiscount } from "@/lib/remembered";
import { trackInitiateCheckout } from "@/lib/meta-pixel";
import { cartLineKey, lineUnitPrice } from "@/lib/premium-bottle";
import type { CartLine, Order, Serviceability, ShippingPlan } from "@/lib/types";

type Fields = Record<string, string>;

const empty = {
  fullName: "",
  phone: "",
  email: "",
  line1: "",
  line2: "",
  city: "",
  state: "Delhi",
  pincode: "",
};

export function CheckoutView() {
  const shop = useShop();
  const { t } = useLanguage();
  const router = useRouter();
  const params = useSearchParams();
  const mode = params.get("mode");
  const [buyNow, setBuyNow] = useState<CartLine[] | null>(null);
  const [form, setForm] = useState(empty);
  const [code, setCode] = useState("");
  const [service, setService] = useState<Serviceability | null>(null);
  const [shippingPlan, setShippingPlan] = useState<ShippingPlan>("Express");
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Fields>({});
  const [paying, setPaying] = useState(false);
  const [rememberedUsedState, setRememberedUsed] = useState(false);
  const rememberedUsed = code.trim().toUpperCase() === REMEMBERED_CODE ? rememberedUsedState : false;
  const checkoutTracked = useRef(false);

  useEffect(() => {
    if (mode !== "now") return;
    const timer = window.setTimeout(() => {
      try {
        const parsed = JSON.parse(sessionStorage.getItem("aura.buynow") || "[]") as CartLine[];
        setBuyNow(Array.isArray(parsed) ? parsed : []);
      } catch {
        setBuyNow([]);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [mode]);

  const signedInId = shop.user?.id ?? "";
  const [seenUserId, setSeenUserId] = useState(signedInId);
  if (shop.user && signedInId !== seenUserId) {
    setSeenUserId(signedInId);
    setForm((current) => ({
      ...current,
      fullName: current.fullName || shop.user?.name || "",
      email: current.email || shop.user?.email || "",
      phone: current.phone || shop.user?.phone || "",
    }));
  }

  const lines = mode === "now" ? buyNow : shop.cart;
  const rows = useMemo(() => {
    return (lines ?? [])
      .map((line) => {
        const product = shop.products.find((item) => item.id === line.productId);
        const size = product?.sizes.find((item) => item.id === line.sizeId);
        if (!product || !size) return null;
        return { line, product, size };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));
  }, [lines, shop.products]);

  const subtotal = rows.reduce((sum, row) => sum + lineUnitPrice(row.size.priceInr, row.line.premiumBottle) * row.line.qty, 0);
  const units = rows.reduce((sum, row) => sum + row.line.qty, 0);

  useEffect(() => {
    if (!rows.length || checkoutTracked.current) return;
    checkoutTracked.current = true;
    trackInitiateCheckout({
      ids: rows.map((row) => row.product.id),
      value: subtotal,
      numItems: units,
    });
  }, [rows, subtotal, units]);
  const discountQuote = applyDiscount(
    subtotal,
    shop.offers.map((offer) => ({ ...offer, active: true })),
    code,
  );
  const rememberedRepeat = code.trim().toUpperCase() === REMEMBERED_CODE && rememberedUsed;
  const stillQuote = rememberedRepeat
    ? rememberedStillDiscount(
        rows.map((row) => ({
          productId: row.product.id,
          slug: row.product.slug,
          qty: row.line.qty,
          unitPriceInr: lineUnitPrice(row.size.priceInr, row.line.premiumBottle),
        })),
      )
    : null;
  const codeDiscount = stillQuote ? stillQuote.discount : discountQuote.discount;
  const quantity = quantityOffer(units);
  const discount = Math.min(subtotal, quantity.discount + codeDiscount);
  const typedCode = code.trim();
  const codeIsKnown = shop.offers.some((offer) => offer.code.toUpperCase() === typedCode.toUpperCase());
  const discountError = typedCode ? stillQuote?.error || (codeIsKnown ? discountQuote.error : undefined) : undefined;
  const detailsReady =
    form.fullName.trim().length >= 2 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) &&
    isIndianMobile(normalizePhone(form.phone)) &&
    form.line1.trim().length >= 4 &&
    form.city.trim().length >= 2 &&
    form.state.trim().length >= 2;
  const deliveryBase: Serviceability | null =
    form.pincode.length === 6 && !PINCODE_PATTERN.test(form.pincode)
      ? {
          serviceable: false,
          pincode: form.pincode,
          shippingInr: 0,
          etaDays: 0,
          courier: "",
          mock: true,
          message: PINCODE_FORMAT_MESSAGE,
        }
      : service;
  const selectedOption =
    deliveryBase?.options?.find((option) => option.mode === shippingPlan) ||
    deliveryBase?.options?.find((option) => option.mode === deliveryBase.shippingMode) ||
    deliveryBase?.options?.[0];
  const delivery: Serviceability | null = deliveryBase?.serviceable
    ? {
        ...deliveryBase,
        shippingInr: selectedOption?.shippingInr ?? deliveryBase.shippingInr,
        etaDays: selectedOption?.etaDays ?? deliveryBase.etaDays,
        courier: selectedOption?.message.split(" · ")[0] || deliveryBase.courier,
        message: selectedOption?.message || deliveryBase.message,
        shippingMode: selectedOption?.mode || deliveryBase.shippingMode,
      }
    : deliveryBase;

  useEffect(() => {
    const ids = ["fullName", "phone", "email", "line1", "line2", "city", "state", "pincode"] as const;
    const pull = () => {
      const next: Record<string, string> = {};
      for (const id of ids) {
        const node = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null;
        if (!node) continue;
        next[id] = id === "pincode" ? node.value.replace(/\D/g, "").slice(0, 6) : node.value;
      }
      if (next.pincode !== undefined && next.pincode.length !== 6) setService(null);
      setForm((current) => {
        const changed = ids.some((id) => next[id] !== undefined && next[id] !== current[id]);
        return changed ? { ...current, ...next } : current;
      });
    };
    pull();
    const onAuto = (event: AnimationEvent) => {
      if (event.animationName === "aura-autofill") pull();
    };
    document.addEventListener("animationstart", onAuto, true);
    const timers = [50, 400, 1200].map((delay) => window.setTimeout(pull, delay));
    return () => {
      document.removeEventListener("animationstart", onAuto, true);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  useEffect(() => {
    if (code.trim().toUpperCase() !== REMEMBERED_CODE) {
      return;
    }
    let cancelled = false;
    void shop
      .authFetch("/api/discounts/remembered", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, phone: form.phone }),
      })
      .then(async (response) => {
        const data = (await response.json()) as { used?: boolean };
        if (!cancelled && response.ok) setRememberedUsed(Boolean(data.used));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [code, form.email, form.phone, shop]);

  useEffect(() => {
    if (form.pincode.length !== 6 || units < 1) return;
    const pincode = form.pincode;
    if (!PINCODE_PATTERN.test(pincode)) return;
    let cancelled = false;
    void (async () => {
      const response = await fetch("/api/shipping/serviceability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pincode, units, merchandise: Math.max(0, subtotal - discount) }),
      });
      const data = (await response.json()) as Serviceability & { error?: string };
      if (cancelled) return;
      if (!response.ok) {
        setService({
          serviceable: false,
          pincode,
          shippingInr: 0,
          etaDays: 0,
          courier: "",
          mock: true,
          message: data.error || "We could not check that pincode.",
        });
        return;
      }
      setService(data);
      if (data.shippingMode) setShippingPlan(data.shippingMode);
      else if (data.options?.some((option) => option.mode === "Express")) setShippingPlan("Express");
      else if (data.options?.[0]?.mode) setShippingPlan(data.options[0].mode);
    })();
    return () => {
      cancelled = true;
    };
  }, [form.pincode, units, subtotal, discount]);

  async function pay(event: FormEvent) {
    event.preventDefault();
    setError("");
    setFields({});
    if (!delivery?.serviceable) {
      setError(delivery?.message || "This pincode is not serviceable. Choose another address before paying.");
      return;
    }
    if (discountError) {
      setError(discountError);
      return;
    }
    setPaying(true);
    try {
      const created = await shop.authFetch("/api/checkout/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: rows.map((row) => ({
            productId: row.line.productId,
            sizeId: row.line.sizeId,
            qty: row.line.qty,
            premiumBottle: Boolean(row.line.premiumBottle),
          })),
          address: { ...form, country: "IN" },
          discountCode: code,
          shippingMode: delivery.shippingMode || shippingPlan,
        }),
      });
      const checkout = await created.json();
      if (!created.ok) {
        failPayment(checkout.error || "Could not start checkout.");
        setFields(checkout.fields || {});
        return;
      }
      if (typeof checkout.shortUrl === "string" && checkout.shortUrl.startsWith("https://")) {
        window.location.assign(checkout.shortUrl);
        return;
      }
      if (shop.payments === "razorpay") {
        failPayment("Razorpay did not return a payment link. Try again.");
        return;
      }
      await finish(checkout.checkoutId);
    } catch (err) {
      failPayment(err instanceof Error && err.message ? err.message : "Payment could not be completed.");
    }
  }

  function failPayment(message: string) {
    setError(message);
    toast.error(message);
    setPaying(false);
  }

  async function finish(checkoutId: string) {
    const response = await shop.authFetch("/api/checkout/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checkoutId, mock: true }),
    });
    const data = await response.json();
    if (!response.ok) {
      failPayment(data.error || "We could not confirm the order.");
      return;
    }
    const order = data.order as Order;
    sessionStorage.setItem("aura.lastOrder", JSON.stringify(order));
    if (mode === "now") sessionStorage.removeItem("aura.buynow");
    else shop.clearPurchased(rows.map((row) => row.line));
    router.push(`/checkout/confirmation?order=${encodeURIComponent(order.id)}`);
  }

  if (mode === "now" && buyNow === null) return <p className="px-6 py-20">{t("Preparing checkout…")}</p>;
  if (!rows.length) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-serif text-5xl">{t("Nothing to check out.")}</h1>
        <Link href="/shop" className="mt-6 inline-block text-[11px] uppercase tracking-[0.2em]">
          {t("Return to the shop")}
        </Link>
      </div>
    );
  }

  const shipping = delivery?.serviceable ? Math.max(0, Math.round(delivery.shippingInr || 0)) : null;
  const total = shipping === null ? null : subtotal - discount + shipping;

  return (
    <form onSubmit={pay} className="mx-auto grid max-w-5xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr]">
      <div className="space-y-8">
        <div>
          <p className="eyebrow text-muted">{t("Checkout")}</p>
          <h1 className="mt-3 font-serif text-6xl">{t("Delivery")}</h1>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Full name")} htmlFor="fullName" error={fields["address.fullName"]}>
            <Input id="fullName" required autoComplete="name" value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} onInput={(event) => setForm({ ...form, fullName: event.currentTarget.value })} aria-invalid={Boolean(fields["address.fullName"])} />
          </Field>
          <Field label={t("Mobile")} htmlFor="phone" error={fields["address.phone"]}>
            <Input id="phone" required inputMode="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} onInput={(event) => setForm({ ...form, phone: event.currentTarget.value })} aria-invalid={Boolean(fields["address.phone"])} />
          </Field>
          <Field label={t("Email")} htmlFor="email" error={fields["address.email"]}>
            <Input id="email" required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} onInput={(event) => setForm({ ...form, email: event.currentTarget.value })} className="sm:col-span-2" aria-invalid={Boolean(fields["address.email"])} />
          </Field>
          <Field label={t("Address")} htmlFor="line1" error={fields["address.line1"]}>
            <Input id="line1" required autoComplete="address-line1" value={form.line1} onChange={(event) => setForm({ ...form, line1: event.target.value })} onInput={(event) => setForm({ ...form, line1: event.currentTarget.value })} className="sm:col-span-2" />
          </Field>
          <Field label={t("Address line 2")} htmlFor="line2">
            <Input id="line2" autoComplete="address-line2" value={form.line2} onChange={(event) => setForm({ ...form, line2: event.target.value })} />
          </Field>
          <Field label={t("City")} htmlFor="city" error={fields["address.city"]}>
            <Input id="city" required autoComplete="address-level2" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} onInput={(event) => setForm({ ...form, city: event.currentTarget.value })} />
          </Field>
          <Field label={t("State")} htmlFor="state" error={fields["address.state"]}>
            <Select id="state" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })}>
              {INDIAN_STATES.map((state) => (
                <option key={state}>{state}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("Pincode")} htmlFor="pincode" error={fields["address.pincode"]}>
            <Input
              id="pincode"
              required
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={6}
              value={form.pincode}
              onChange={(event) => {
                const pincode = event.target.value.replace(/\D/g, "").slice(0, 6);
                setForm({ ...form, pincode });
                if (pincode.length !== 6) setService(null);
              }}
              onInput={(event) => {
                const pincode = event.currentTarget.value.replace(/\D/g, "").slice(0, 6);
                setForm({ ...form, pincode });
                if (pincode.length !== 6) setService(null);
              }}
            />
          </Field>
        </div>
        <p className={delivery && !delivery.serviceable ? "text-sm text-red-800" : "text-sm text-muted"} aria-live="polite" role={delivery && !delivery.serviceable ? "alert" : undefined}>
          {delivery?.serviceable
            ? t("Choose a delivery speed. Express is the faster Delhivery lane when it is available for your pincode.")
            : delivery
              ? t(delivery.message)
              : t("Enter your pincode to calculate shipping.")}
        </p>
        {delivery?.serviceable && delivery.options && delivery.options.length > 0 ? (
          <fieldset className="space-y-2">
            <legend className="text-[11px] uppercase tracking-[0.18em] text-muted">{t("Delivery")}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {delivery.options.map((option) => {
                const selected = (delivery.shippingMode || shippingPlan) === option.mode;
                return (
                  <button
                    key={option.mode}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setShippingPlan(option.mode)}
                    className={`min-h-11 border px-4 py-3 text-left text-sm ${selected ? "border-navy bg-navy text-ice" : "border-line bg-white"}`}
                  >
                    <span className="block font-medium">{t(option.label)}</span>
                    <span className={`mt-1 block text-xs ${selected ? "text-ice/80" : "text-muted"}`}>
                      {t(`about ${option.etaDays} day${option.etaDays === 1 ? "" : "s"}`)} · {formatInr(option.shippingInr)}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : null}
        <Field label={t("Discount code")} htmlFor="code" error={fields.discountCode || discountError ? t(fields.discountCode || discountError || "") : undefined}>
          <Input id="code" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder={shop.offers[0]?.code || t("Code")} />
        </Field>
        <ul className="text-sm text-muted">
          {SELECT_SAVE_OFFERS.map((offer) => (
            <li key={offer.units}>{t(offer.label)}</li>
          ))}
          {shop.offers.map((offer) => (
            <li key={offer.code}>
              {offer.code} — {t(offer.label)}
              {offer.code.toUpperCase() === REMEMBERED_CODE ? ` ${t(REMEMBERED_REPEAT_MESSAGE)}` : ""}
            </li>
          ))}
        </ul>
        {error ? (
          <p className="text-sm text-red-800" role="alert">
            {t(error)}
          </p>
        ) : null}
        <Button type="submit" disabled={paying || !detailsReady || !delivery?.serviceable || Boolean(discountError)}>
          {paying ? (shop.payments === "razorpay" ? t("Redirecting to Razorpay…") : t("Placing the order")) : shop.payments === "razorpay" ? t("Pay with Razorpay") : t("Place preview order")}
        </Button>
        <p className="text-xs leading-5 text-muted">
          {shop.payments === "razorpay"
            ? t("You will be taken to Razorpay to pay by UPI, card, or netbanking.")
            : t("No charge is made. Connect Razorpay keys to take a real test payment.")}{" "}
          {shop.shipping === "delhivery" ? t("Delhivery books the shipment after payment.") : t("A preview airway bill is created until Delhivery is connected.")}
        </p>
      </div>
      <aside className="h-fit border border-line bg-paper p-6">
        <h2 className="font-serif text-3xl">{t("Order")}</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {rows.map(({ line, product, size }) => {
            const unit = lineUnitPrice(size.priceInr, line.premiumBottle);
            return (
              <li key={cartLineKey(line)} className="flex justify-between gap-4">
                <span>
                  {product.name} · {size.label}
                  {line.premiumBottle ? ` · ${t("Premium bottle")}` : ""} × {line.qty}
                </span>
                <span className="tabular-nums">{formatInr(unit * line.qty)}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 flex justify-between border-t border-line pt-4 text-sm">
          <span>{t("Subtotal")}</span>
          <span className="tabular-nums">{formatInr(subtotal)}</span>
        </p>
        {quantity.discount > 0 ? (
          <p className="mt-2 flex justify-between gap-4 text-sm text-muted">
            <span>{t(quantity.label)}</span>
            <span className="shrink-0 whitespace-nowrap tabular-nums">−{formatInr(quantity.discount)}</span>
          </p>
        ) : null}
        {codeDiscount > 0 ? (
          <p className="mt-2 flex justify-between text-sm text-muted">
            <span>{stillQuote?.label ? t(stillQuote.label) : `${t("Discount")}${discountQuote.code ? ` ${discountQuote.code}` : ""}`}</span>
            <span className="tabular-nums">−{formatInr(codeDiscount)}</span>
          </p>
        ) : null}
        <p className="mt-2 flex justify-between text-sm text-muted">
          <span>{t("Shipping")}{delivery?.shippingMode ? ` · ${t(delivery.shippingMode)}` : ""}</span>
          <span className="tabular-nums">{shipping === null ? "—" : formatInr(shipping)}</span>
        </p>
        {delivery?.serviceable && delivery.etaDays ? (
          <p className="mt-1 text-xs text-muted">{t(`About ${delivery.etaDays} day${delivery.etaDays === 1 ? "" : "s"} after dispatch`)}</p>
        ) : null}
        <p className="mt-3 flex justify-between font-serif text-2xl">
          <span>{t("Total to pay")}</span>
          <span className="tabular-nums">{total === null ? "—" : formatInr(total)}</span>
        </p>
      </aside>
    </form>
  );
}
