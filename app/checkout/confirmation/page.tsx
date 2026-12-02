"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatInr, formatWhenTime } from "@/lib/format";
import type { Order } from "@/lib/types";

function Confirmation() {
  const params = useSearchParams();
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    try {
      const stored = JSON.parse(sessionStorage.getItem("aura.lastOrder") || "null") as Order | null;
      if (stored && (!params.get("order") || stored.id === params.get("order"))) setOrder(stored);
    } catch {
      setOrder(null);
    }
  }, [params]);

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
            A note is kept for {order.email}. {order.shipment?.awb ? `Airway bill ${order.shipment.awb}.` : "The airway bill will appear once the courier assigns it."}
          </p>
          <ol className="mt-8 space-y-4 border-l border-line pl-5">
            {order.timeline.map((event) => (
              <li key={event.key}>
                <p className="text-sm">{event.label}</p>
                <p className="text-xs text-muted">
                  {formatWhenTime(event.at)}
                  {event.note ? ` · ${event.note}` : ""}
                </p>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="mt-4 text-muted">If you just paid, the confirmation is stored in this browser. You can also track it with the order id.</p>
      )}
      <Link href="/track" className="mt-8 inline-flex text-[11px] uppercase tracking-[0.2em]">
        Track this order
      </Link>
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
