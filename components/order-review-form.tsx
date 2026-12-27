"use client";

import { useState, type FormEvent } from "react";
import { DecimalStars } from "@/components/decimal-stars";
import { Button, Field, Textarea } from "@/components/ui";
import type { Order } from "@/lib/types";

export function OrderReviewForm({ order }: { order: Order }) {
  const uniqueItems = order.items.filter((item, index, list) => list.findIndex((entry) => entry.productId === item.productId) === index);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState("");
  const [recommendations, setRecommendations] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(Boolean(order.review));
  const [sending, setSending] = useState(false);
  const [skipped, setSkipped] = useState(false);

  if (order.paymentStatus !== "paid") return null;
  if (skipped) return null;
  if (done) {
    return (
      <p className="mt-10 text-lg" role="status">
        Thank you. Your rating and notes are saved with this order.
      </p>
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    setError("");
    const response = await fetch("/api/orders/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: order.id,
        email: order.email,
        ratings: uniqueItems
          .filter((item) => ratings[item.productId])
          .map((item) => ({ productId: item.productId, rating: ratings[item.productId] })),
        feedback,
        recommendations,
      }),
    });
    const data = await response.json();
    setSending(false);
    if (!response.ok) {
      setError(data.error || "The rating could not be saved.");
      return;
    }
    setDone(true);
  }

  return (
    <form onSubmit={submit} className="mt-12 border border-line bg-paper p-5 sm:p-6">
      <p className="eyebrow text-gold">After purchase</p>
      <h2 className="mt-3 font-serif text-4xl leading-none">Rate the perfumes you bought</h2>
      <p className="mt-3 text-sm leading-6 text-muted">
        Optional. The order is already placed. Stars can land on tenths, such as 4, 4.1, 4.2, 4.5, or 5.
      </p>
      <div className="mt-6 space-y-6">
        {uniqueItems.map((item) => (
          <Field key={item.productId} label={item.name} htmlFor={`rating-${item.productId}`}>
            <DecimalStars
              id={`rating-${item.productId}`}
              label={`Rating for ${item.name}`}
              value={ratings[item.productId] ?? null}
              onChange={(rating) => setRatings((current) => ({ ...current, [item.productId]: rating }))}
            />
          </Field>
        ))}
      </div>
      <div className="mt-6 space-y-4">
        <Field label="Feedback" htmlFor="order-feedback" hint="Optional. How the scent wore.">
          <Textarea id="order-feedback" value={feedback} onChange={(event) => setFeedback(event.target.value)} />
        </Field>
        <Field label="Recommendations" htmlFor="order-recommendations" hint="Optional. What the house should try next.">
          <Textarea id="order-recommendations" value={recommendations} onChange={(event) => setRecommendations(event.target.value)} />
        </Field>
      </div>
      {error ? <p className="mt-4 text-sm text-red-800">{error}</p> : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button type="submit" disabled={sending}>
          {sending ? "Saving" : "Save rating and feedback"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setSkipped(true)}>
          Skip for now
        </Button>
      </div>
    </form>
  );
}
