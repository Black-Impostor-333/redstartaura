"use client";

import { useState, type FormEvent } from "react";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";

export function FeedbackForm({ fragrances }: { fragrances: string[] }) {
  const [form, setForm] = useState({ name: "", email: "", phone: "", fragrance: "", orderId: "", message: "", company: "" });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [fromBuyer, setFromBuyer] = useState(false);
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    setError("");
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    setSending(false);
    if (!response.ok) {
      setError(data.error || "The feedback could not be sent.");
      return;
    }
    setFromBuyer(Boolean(data.fromBuyer));
    setDone(true);
  }

  if (done) {
    return (
      <p className="mt-8 text-lg" role="status">
        {fromBuyer
          ? "Received. Feedback from customers who have already purchased is especially valuable, and we use it to improve the next batch."
          : "Received. We read every note. Feedback from customers who have already purchased is more valuable, because they have worn the fragrance."}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4">
      <Field label="Name" htmlFor="feedback-name">
        <Input id="feedback-name" required autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
      </Field>
      <Field label="Email" htmlFor="feedback-email">
        <Input
          id="feedback-email"
          type="email"
          required
          autoComplete="email"
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
        />
      </Field>
      <Field label="Phone" htmlFor="feedback-phone" hint="Optional.">
        <Input id="feedback-phone" autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
      </Field>
      <Field
        label="Order id"
        htmlFor="feedback-order"
        hint="Optional. Use the same email or phone as the order so we can mark this as buyer feedback."
      >
        <Input id="feedback-order" value={form.orderId} onChange={(event) => setForm({ ...form, orderId: event.target.value.toUpperCase() })} />
      </Field>
      <Field label="Fragrance" htmlFor="feedback-fragrance" hint="Optional.">
        <Select id="feedback-fragrance" value={form.fragrance} onChange={(event) => setForm({ ...form, fragrance: event.target.value })}>
          <option value="">The house in general</option>
          {fragrances.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Your feedback" htmlFor="feedback-message" hint="What worked, and what the next batch should do better.">
        <Textarea id="feedback-message" required value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} />
      </Field>
      <input className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} />
      {error ? <p className="text-sm text-red-800">{error}</p> : null}
      <Button type="submit" disabled={sending}>
        {sending ? "Sending" : "Send feedback"}
      </Button>
    </form>
  );
}
