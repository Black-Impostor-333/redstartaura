"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Field, Input } from "@/components/ui";
import { useShop } from "@/components/shop-context";
import { formatInr, formatWhen } from "@/lib/format";
import type { Order } from "@/lib/types";

export function AccountView() {
  const shop = useShop();
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [error, setError] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!shop.user) return;
    let active = true;
    void shop.authFetch("/api/orders/mine").then(async (response) => {
      if (!response.ok || !active) return;
      const data = (await response.json()) as { orders?: Order[] };
      setOrders(data.orders ?? []);
    });
    return () => {
      active = false;
    };
  }, [shop.authFetch, shop.user]);

  useEffect(() => {
    if (!shop.user) return;
    setForm((current) => ({ ...current, name: shop.user?.name || "", email: shop.user?.email || "", phone: shop.user?.phone || "" }));
  }, [shop.user]);

  useEffect(() => {
    const next = params.get("next");
    if (shop.user && next && next.startsWith("/") && !next.startsWith("//")) router.replace(next);
  }, [params, router, shop.user]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (shop.preview) {
        const response = await fetch(mode === "in" ? "/api/auth/signin" : "/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not sign in.");
        await shop.refreshUser();
      } else {
        const [{ createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile }, { clientAuth }] = await Promise.all([
          import("firebase/auth"),
          import("@/lib/firebase-client"),
        ]);
        const auth = clientAuth();
        if (mode === "up") {
          const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);
          await updateProfile(cred.user, { displayName: form.name });
          await shop.authFetch("/api/auth/me", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: form.name, phone: form.phone }),
          });
        } else {
          await signInWithEmailAndPassword(auth, form.email, form.password);
        }
        await shop.refreshUser();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await shop.authFetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: form.name || shop.user?.name, phone: form.phone }),
    });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(data.error || "Could not save the profile.");
      return;
    }
    await shop.refreshUser();
  }

  if (!shop.authReady) return <p className="px-6 py-20">Opening your account…</p>;

  if (!shop.user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <h1 className="font-serif text-6xl">{mode === "in" ? "Sign in" : "Create an account"}</h1>
        {shop.preview ? (
          <p className="mt-4 text-sm leading-6 text-muted">
            Preview atelier: admin@aura.test · password aura-preview. Any other email with 8 or more characters creates a customer account.
          </p>
        ) : (
          <p className="mt-4 text-sm text-muted">Email and password, through Firebase. Verify the email if you are signing in as the house.</p>
        )}
        <form onSubmit={submit} className="mt-8 space-y-4">
          {mode === "up" ? (
            <Field label="Name" htmlFor="name">
              <Input id="name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
          ) : null}
          <Field label="Email" htmlFor="email">
            <Input id="email" type="email" required autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </Field>
          <Field label="Password" htmlFor="password">
            <Input id="password" type="password" required minLength={8} autoComplete={mode === "in" ? "current-password" : "new-password"} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
          </Field>
          {mode === "up" ? (
            <Field label="Phone" htmlFor="phone" hint="Optional.">
              <Input id="phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
            </Field>
          ) : null}
          {error ? <p className="text-sm text-red-800">{error}</p> : null}
          <Button type="submit" disabled={busy}>
            {busy ? "Please wait" : mode === "in" ? "Sign in" : "Create account"}
          </Button>
        </form>
        <button type="button" className="mt-6 text-[11px] uppercase tracking-[0.16em] text-muted" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <p className="eyebrow text-muted">Account</p>
      <h1 className="mt-3 font-serif text-6xl">{shop.user.name || "Your account"}</h1>
      <p className="mt-2 text-sm text-muted">{shop.user.email}</p>
      <div className="mt-6 flex flex-wrap gap-4">
        {shop.user.admin ? (
          <Link href="/admin" className="text-[11px] uppercase tracking-[0.18em]">
            Open the atelier
          </Link>
        ) : null}
        <button type="button" className="text-[11px] uppercase tracking-[0.18em] text-muted" onClick={() => void shop.signOut()}>
          Sign out
        </button>
      </div>
      <form onSubmit={saveProfile} className="mt-10 grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="profile-name">
          <Input id="profile-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </Field>
        <Field label="Phone" htmlFor="profile-phone">
          <Input id="profile-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
        </Field>
        <Button type="submit" disabled={busy}>
          Save profile
        </Button>
      </form>
      {error ? <p className="mt-3 text-sm text-red-800">{error}</p> : null}
      <h2 className="mt-14 font-serif text-4xl">Orders</h2>
      {orders.length ? (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {orders.map((order) => (
            <li key={order.id} className="flex flex-wrap items-baseline justify-between gap-3 py-4">
              <div>
                <p className="font-medium">{order.id}</p>
                <p className="text-sm text-muted">
                  {formatWhen(order.createdAt)} · {order.fulfilmentStatus}
                  {order.shipment?.awb ? ` · AWB ${order.shipment.awb}` : ""}
                </p>
              </div>
              <p className="tabular-nums">{formatInr(order.total)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-muted">No orders on this account yet.</p>
      )}
    </div>
  );
}
