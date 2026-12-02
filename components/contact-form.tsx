"use client";

import { useState, type FormEvent } from "react";
import { Button, Field, Input, Textarea } from "@/components/ui";

export function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "", company: "" });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    setError("");
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    setSending(false);
    if (!response.ok) {
      setError(data.error || "The message could not be sent.");
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <p className="mt-8 text-lg" role="status">
        Received. The house will reply to {form.email}.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4">
      <Field label="Name" htmlFor="name">
        <Input id="name" required autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
      </Field>
      <Field label="Email" htmlFor="email">
        <Input id="email" type="email" required autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
      </Field>
      <Field label="Phone" htmlFor="phone" hint="Optional.">
        <Input id="phone" autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
      </Field>
      <Field label="Message" htmlFor="message">
        <Textarea id="message" required value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} />
      </Field>
      <input className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} />
      {error ? <p className="text-sm text-red-800">{error}</p> : null}
      <Button type="submit" disabled={sending}>
        {sending ? "Sending" : "Send"}
      </Button>
    </form>
  );
}
