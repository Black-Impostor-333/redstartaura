"use client";

import { useState, type FormEvent } from "react";
import { Button, Field, Input } from "@/components/ui";
import { formatInr, formatWhenTime } from "@/lib/format";
import type { Order } from "@/lib/types";

export function TrackView() {
  const [form, setForm] = useState({ orderId: "", email: "", phone: "" });
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setOrder(null);
    const response = await fetch("/api/orders/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(data.error || "We could not find that order.");
      return;
    }
    setOrder(data.order as Order);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <p className="eyebrow text-muted">Orders</p>
      <h1 className="mt-3 font-serif text-6xl">Track</h1>
      <p className="mt-4 text-muted">Use the order id and the email or phone from checkout.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <Field label="Order id" htmlFor="orderId">
          <Input id="orderId" required value={form.orderId} onChange={(event) => setForm({ ...form, orderId: event.target.value })} placeholder="AURA-" />
        </Field>
        <Field label="Email" htmlFor="email">
          <Input id="email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
        </Field>
        <Field label="Or phone" htmlFor="phone">
          <Input id="phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
        </Field>
        {error ? <p className="text-sm text-red-800">{error}</p> : null}
        <Button type="submit" disabled={loading}>
          {loading ? "Looking" : "Show status"}
        </Button>
      </form>
      {order ? (
        <section className="mt-12" aria-live="polite">
          <h2 className="font-serif text-4xl">{order.id}</h2>
          <p className="mt-2 text-sm text-muted">
            {formatInr(order.total)} · {order.address.city} · {order.fulfilmentStatus}
          </p>
          {order.shipment?.awb ? (
            <p className="mt-3 text-sm">
              AWB {order.shipment.awb}
              {order.shipment.courier ? ` · ${order.shipment.courier}` : ""}
              {order.shipment.mock ? " · preview" : ""}
              {order.shipment.trackingUrl ? (
                <>
                  {" "}
                  ·{" "}
                  <a className="underline" href={order.shipment.trackingUrl} target="_blank" rel="noreferrer">
                    Courier tracking
                  </a>
                </>
              ) : null}
            </p>
          ) : (
            <p className="mt-3 text-sm text-muted">{order.shipment?.error || "Airway bill pending."}</p>
          )}
          <ol className="mt-6 space-y-4 border-l border-line pl-5">
            {order.timeline.map((event) => (
              <li key={`${event.key}-${event.at}`}>
                <p>{event.label}</p>
                <p className="text-xs text-muted">
                  {formatWhenTime(event.at)}
                  {event.note ? ` · ${event.note}` : ""}
                </p>
              </li>
            ))}
          </ol>
          {order.shipment?.activities?.length ? (
            <div className="mt-8">
              <h3 className="text-[11px] uppercase tracking-[0.18em] text-muted">Courier updates</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {order.shipment.activities.map((activity, index) => (
                  <li key={`${activity.at}-${index}`}>
                    {activity.status}
                    {activity.location ? ` · ${activity.location}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
