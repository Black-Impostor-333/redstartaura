"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button, Field, Input, Select } from "@/components/ui";
import { useShop } from "@/components/shop-context";
import { formatInr } from "@/lib/format";
import { INDIAN_STATES, PINCODE_FORMAT_MESSAGE, PINCODE_PATTERN } from "@/lib/india";
import { applyDiscount } from "@/lib/pricing";
import type { CartLine, Order, Serviceability } from "@/lib/types";

type Fields = Record<string, string>;

type RazorpaySuccess = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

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
  const router = useRouter();
  const params = useSearchParams();
  const mode = params.get("mode");
  const [buyNow, setBuyNow] = useState<CartLine[] | null>(null);
  const [form, setForm] = useState(empty);
  const [code, setCode] = useState("");
  const [service, setService] = useState<Serviceability | null>(null);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Fields>({});
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (mode !== "now") return;
    try {
      const parsed = JSON.parse(sessionStorage.getItem("aura.buynow") || "[]") as CartLine[];
      setBuyNow(Array.isArray(parsed) ? parsed : []);
    } catch {
      setBuyNow([]);
    }
  }, [mode]);

  useEffect(() => {
    if (shop.user) {
      setForm((current) => ({
        ...current,
        fullName: current.fullName || shop.user?.name || "",
        email: current.email || shop.user?.email || "",
        phone: current.phone || shop.user?.phone || "",
      }));
    }
  }, [shop.user]);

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

  const subtotal = rows.reduce((sum, row) => sum + row.size.priceInr * row.line.qty, 0);
  const units = rows.reduce((sum, row) => sum + row.line.qty, 0);
  const discountQuote = applyDiscount(
    subtotal,
    shop.offers.map((offer) => ({ ...offer, active: true })),
    code,
  );
  const discount = discountQuote.discount;
  const codeIsKnown = shop.offers.some((offer) => offer.code.toUpperCase() === code.trim().toUpperCase());
  const discountError = code.trim() && codeIsKnown ? discountQuote.error : undefined;
  const delivery: Serviceability | null =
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
          items: rows.map((row) => ({ productId: row.line.productId, sizeId: row.line.sizeId, qty: row.line.qty })),
          address: { ...form, country: "IN" },
          discountCode: code,
        }),
      });
      const checkout = await created.json();
      if (!created.ok) {
        failPayment(checkout.error || "Could not start checkout.");
        setFields(checkout.fields || {});
        return;
      }
      if (checkout.razorpay) {
        await openRazorpay(checkout.razorpay, checkout.checkoutId);
      } else {
        await finish(checkout.checkoutId);
      }
    } catch (err) {
      failPayment(err instanceof Error && err.message ? err.message : "Payment could not be completed.");
    }
  }

  function failPayment(message: string) {
    setError(message);
    toast.error(message);
    setPaying(false);
  }

  async function openRazorpay(
    razorpay: { keyId?: string; key?: string; orderId?: string; amount?: number; currency?: string },
    checkoutId: string,
  ) {
    const keyId = razorpay.keyId || razorpay.key || "";
    const orderId = razorpay.orderId || "";
    const amount = razorpay.amount || 0;
    if (!keyId || !orderId || amount < 100) {
      throw new Error("Razorpay did not return a payment key. Try again.");
    }
    await loadRazorpay();
    const Razorpay = window.Razorpay;
    if (typeof Razorpay !== "function") throw new Error("Razorpay did not load. Try again.");
    let closed = false;
    const instance = new Razorpay({
      key: keyId,
      amount,
      currency: razorpay.currency || "INR",
      name: "AURA",
      description: "Eau de Parfum",
      order_id: orderId,
      prefill: { name: form.fullName, email: form.email, contact: form.phone },
      theme: { color: "#0B1424" },
      handler: (response: RazorpaySuccess) => {
        closed = true;
        void finish(checkoutId, response);
      },
      modal: {
        ondismiss: () => {
          closed = true;
          failPayment("Payment window closed.");
        },
      },
    });
    instance.on("payment.failed", () => {
      closed = true;
      failPayment("The payment was not completed.");
    });
    instance.open();
    const opened = await waitForRazorpayModal();
    if (!opened && !closed) throw new Error("The Razorpay window did not open. Try again.");
  }

  async function finish(checkoutId: string, payment?: RazorpaySuccess) {
    const response = await shop.authFetch("/api/checkout/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        checkoutId,
        mock: !payment,
        razorpay_order_id: payment?.razorpay_order_id,
        razorpay_payment_id: payment?.razorpay_payment_id,
        razorpay_signature: payment?.razorpay_signature,
      }),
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

  if (mode === "now" && buyNow === null) return <p className="px-6 py-20">Preparing checkout…</p>;
  if (!rows.length) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-serif text-5xl">Nothing to check out.</h1>
        <Link href="/shop" className="mt-6 inline-block text-[11px] uppercase tracking-[0.2em]">
          Return to the shop
        </Link>
      </div>
    );
  }

  const shipping = delivery?.serviceable ? delivery.shippingInr : null;
  const total = shipping === null ? null : subtotal - discount + shipping;

  return (
    <form onSubmit={pay} className="mx-auto grid max-w-5xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr]">
      <div className="space-y-8">
        <div>
          <p className="eyebrow text-muted">Checkout</p>
          <h1 className="mt-3 font-serif text-6xl">Delivery</h1>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="fullName" error={fields["address.fullName"]}>
            <Input id="fullName" required autoComplete="name" value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} aria-invalid={Boolean(fields["address.fullName"])} />
          </Field>
          <Field label="Mobile" htmlFor="phone" error={fields["address.phone"]}>
            <Input id="phone" required inputMode="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} aria-invalid={Boolean(fields["address.phone"])} />
          </Field>
          <Field label="Email" htmlFor="email" error={fields["address.email"]}>
            <Input id="email" required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="sm:col-span-2" aria-invalid={Boolean(fields["address.email"])} />
          </Field>
          <Field label="Address" htmlFor="line1" error={fields["address.line1"]}>
            <Input id="line1" required autoComplete="address-line1" value={form.line1} onChange={(event) => setForm({ ...form, line1: event.target.value })} className="sm:col-span-2" />
          </Field>
          <Field label="Address line 2" htmlFor="line2">
            <Input id="line2" autoComplete="address-line2" value={form.line2} onChange={(event) => setForm({ ...form, line2: event.target.value })} />
          </Field>
          <Field label="City" htmlFor="city" error={fields["address.city"]}>
            <Input id="city" required autoComplete="address-level2" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
          </Field>
          <Field label="State" htmlFor="state" error={fields["address.state"]}>
            <Select id="state" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })}>
              {INDIAN_STATES.map((state) => (
                <option key={state}>{state}</option>
              ))}
            </Select>
          </Field>
          <Field label="Pincode" htmlFor="pincode" error={fields["address.pincode"]}>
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
            />
          </Field>
        </div>
        <p className={delivery && !delivery.serviceable ? "text-sm text-red-800" : "text-sm text-muted"} aria-live="polite" role={delivery && !delivery.serviceable ? "alert" : undefined}>
          {delivery?.serviceable
            ? `${delivery.message}. Shipping ${formatInr(delivery.shippingInr)}.`
            : delivery
              ? delivery.message
              : "Enter your pincode to calculate shipping."}
        </p>
        <Field label="Discount code" htmlFor="code" error={fields.discountCode || discountError}>
          <Input id="code" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder={shop.offers[0]?.code || "Code"} />
        </Field>
        {shop.offers.length ? (
          <ul className="text-sm text-muted">
            {shop.offers.map((offer) => (
              <li key={offer.code}>
                {offer.code} — {offer.label}
              </li>
            ))}
          </ul>
        ) : null}
        {error ? (
          <p className="text-sm text-red-800" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={paying || !delivery?.serviceable || Boolean(discountError)}>
          {paying ? "Placing the order" : shop.payments === "razorpay" ? "Pay with Razorpay" : "Place preview order"}
        </Button>
        <p className="text-xs leading-5 text-muted">
          {shop.payments === "razorpay"
            ? "UPI, cards, and netbanking via Razorpay test mode."
            : "No charge is made. Connect Razorpay keys to take a real test payment."}{" "}
          {shop.shipping === "shiprocket" ? "Shiprocket books the shipment after payment." : "A preview airway bill is created until Shiprocket is connected."}
        </p>
      </div>
      <aside className="h-fit border border-line bg-paper p-6">
        <h2 className="font-serif text-3xl">Order</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {rows.map(({ line, product, size }) => (
            <li key={`${line.productId}-${line.sizeId}`} className="flex justify-between gap-4">
              <span>
                {product.name} · {size.label} × {line.qty}
              </span>
              <span className="tabular-nums">{formatInr(size.priceInr * line.qty)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex justify-between border-t border-line pt-4 text-sm">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatInr(subtotal)}</span>
        </p>
        {discount > 0 ? (
          <p className="mt-2 flex justify-between text-sm text-muted">
            <span>Discount{discountQuote.code ? ` ${discountQuote.code}` : ""}</span>
            <span className="tabular-nums">−{formatInr(discount)}</span>
          </p>
        ) : null}
        <p className="mt-2 flex justify-between text-sm text-muted">
          <span>Shipping</span>
          <span className="tabular-nums">{shipping === null ? "—" : formatInr(shipping)}</span>
        </p>
        <p className="mt-3 flex justify-between font-serif text-2xl">
          <span>Total to pay</span>
          <span className="tabular-nums">{total === null ? "—" : formatInr(total)}</span>
        </p>
      </aside>
    </form>
  );
}

const RAZORPAY_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpay() {
  if (typeof window.Razorpay === "function") return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    let script = document.querySelector(`script[src="${RAZORPAY_SRC}"]`) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.src = RAZORPAY_SRC;
      script.async = true;
      document.body.appendChild(script);
    }
    const started = Date.now();
    let settled = false;
    const timer = window.setInterval(() => {
      if (settled) return;
      if (typeof window.Razorpay === "function") {
        settled = true;
        window.clearInterval(timer);
        resolve();
      } else if (Date.now() - started > 8000) {
        settled = true;
        window.clearInterval(timer);
        reject(new Error("Razorpay did not load. Try again."));
      }
    }, 50);
    script.addEventListener("error", () => {
      if (settled) return;
      settled = true;
      window.clearInterval(timer);
      reject(new Error("Razorpay could not be loaded."));
    });
  });
}

function waitForRazorpayModal() {
  return new Promise<boolean>((resolve) => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      const opened = Boolean(document.querySelector(".razorpay-container, iframe.razorpay-checkout-frame"));
      if (opened || Date.now() - started > 1800) {
        window.clearInterval(timer);
        resolve(opened);
      }
    }, 100);
  });
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: () => void) => void;
    };
  }
}
