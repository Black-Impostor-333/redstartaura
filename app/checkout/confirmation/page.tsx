"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { OrderReviewForm } from "@/components/order-review-form";
import { useShop } from "@/components/shop-context";
import { formatInr, formatWhenTime, shipmentTrackUrl } from "@/lib/format";
import { trackPurchase } from "@/lib/meta-pixel";
import type { Order } from "@/lib/types";

function unpaidCopy(status: string) {
  if (status === "cancelled") return "The payment was cancelled.";
  if (status === "expired") return "This payment link has expired.";
  return "The payment was not completed.";
}

function Confirmation() {
  const params = useSearchParams();
  const shop = useShop();
  const clearPurchased = useRef(shop.clearPurchased);
  const authFetch = useRef(shop.authFetch);
  const query = params.toString();
  const paymentReturn = Boolean(
    params.get("razorpay_payment_id") &&
      params.get("razorpay_payment_link_id") &&
      params.get("razorpay_payment_link_reference_id") &&
      params.get("razorpay_payment_link_status") &&
      params.get("razorpay_signature"),
  );
  const [order, setOrder] = useState<Order | null>(null);
  const [problem, setProblem] = useState("");
  const [checking, setChecking] = useState(paymentReturn);

  useEffect(() => {
    clearPurchased.current = shop.clearPurchased;
    authFetch.current = shop.authFetch;
  }, [shop.authFetch, shop.clearPurchased]);

  useEffect(() => {
    const current = new URLSearchParams(query);
    const paymentId = current.get("razorpay_payment_id") || "";
    const paymentLinkId = current.get("razorpay_payment_link_id") || "";
    const referenceId = current.get("razorpay_payment_link_reference_id") || "";
    const status = current.get("razorpay_payment_link_status") || "";
    const signature = current.get("razorpay_signature") || "";
    const orderId = current.get("order") || "";
    if (paymentId && paymentLinkId && referenceId && status && signature) {
      let cancelled = false;
      void authFetch.current("/api/checkout/callback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          razorpay_payment_id: paymentId,
          razorpay_payment_link_id: paymentLinkId,
          razorpay_payment_link_reference_id: referenceId,
          razorpay_payment_link_status: status,
          razorpay_signature: signature,
        }),
      })
        .then(async (response) => {
          const data = (await response.json()) as { paid?: boolean; status?: string; order?: Order; error?: string };
          if (cancelled) return;
          if (!response.ok) {
            setProblem(data.error || "We could not confirm the payment.");
            return;
          }
          if (data.paid && data.order) {
            setOrder(data.order);
            sessionStorage.setItem("aura.lastOrder", JSON.stringify(data.order));
            clearPurchased.current(
              data.order.items.map((item) => ({
                productId: item.productId,
                sizeId: item.sizeId,
                qty: item.qty,
                premiumBottle: item.premiumBottle,
              })),
            );
            return;
          }
          setProblem(unpaidCopy(data.status || status));
        })
        .catch(() => {
          if (!cancelled) setProblem("We could not confirm the payment.");
        })
        .finally(() => {
          if (!cancelled) setChecking(false);
        });
      return () => {
        cancelled = true;
      };
    }

    const timer = window.setTimeout(() => {
      try {
        const stored = JSON.parse(sessionStorage.getItem("aura.lastOrder") || "null") as Order | null;
        if (stored && (!orderId || stored.id === orderId)) setOrder(stored);
        else if (orderId) setProblem("If you closed Razorpay before paying, the order is not placed yet.");
      } catch {
        setOrder(null);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!order || order.paymentStatus !== "paid" || order.paymentMethod !== "razorpay") return;
    trackPurchase({
      orderId: order.id,
      ids: order.items.map((item) => item.productId),
      value: order.total,
      numItems: order.items.reduce((sum, item) => sum + item.qty, 0),
    });
  }, [order]);

  if (checking) return <p className="px-6 py-20">Confirming your payment…</p>;

  if (problem && !order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <p className="eyebrow text-muted">Payment</p>
        <h1 className="mt-3 font-serif text-6xl">The payment was not completed.</h1>
        <p className="mt-4 text-muted">{problem}</p>
        <Link href="/checkout" className="mt-8 inline-flex text-[11px] uppercase tracking-[0.2em]">
          Try again
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <p className="eyebrow text-muted">Confirmed</p>
      <h1 className="mt-3 font-serif text-6xl">The order is placed.</h1>
      {order ? (
        <>
          <p className="mt-4 text-lg">
            {order.id} · {formatInr(order.total)}
          </p>
          <p className="mt-2 text-sm text-muted">
            A note is kept for {order.email}.{" "}
            {order.shipment?.awb ? (
              <>
                Waybill {order.shipment.awb}. Tracking ID {order.shipment.awb}.{" "}
                {shipmentTrackUrl(order.shipment) ? (
                  <a className="underline" href={shipmentTrackUrl(order.shipment)} target="_blank" rel="noreferrer">
                    Track with Delhivery
                  </a>
                ) : null}
              </>
            ) : (
              "The waybill will appear once Delhivery assigns it."
            )}
          </p>
          <ol className="mt-8 space-y-4 border-l border-line pl-5">
            {order.timeline.map((event) => (
              <li key={`${event.key}-${event.at}`}>
                <p className="text-sm">{event.label}</p>
                <p className="text-xs text-muted">
                  {formatWhenTime(event.at)}
                  {event.note ? ` · ${event.note}` : ""}
                </p>
              </li>
            ))}
          </ol>
          <OrderReviewForm order={order} />
        </>
      ) : (
        <p className="mt-4 text-muted">If you just paid, the confirmation is stored in this browser. You can also track it with the order id.</p>
      )}
      <div className="mt-8 flex flex-wrap gap-6">
        <Link href="/track" className="inline-flex text-[11px] uppercase tracking-[0.2em]">
          Track this order
        </Link>
        <Link href="/feedback" className="inline-flex text-[11px] uppercase tracking-[0.2em]">
          Share buyer feedback
        </Link>
      </div>
    </div>
  );
}

export default function ConfirmationPage() {
  return (
    <Suspense fallback={<p className="px-6 py-20">Opening the confirmation…</p>}>
      <Confirmation />
    </Suspense>
  );
}
