"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { useShop } from "@/components/shop-context";
import { SAFETY_COPY } from "@/lib/catalog";
import { formatInr, formatWhen, shipmentTrackUrl } from "@/lib/format";
import type { ContactMessage, CustomerRow, DiscountCode, FulfilmentStatus, HomeContent, InventoryItem, Order, Product } from "@/lib/types";

type AdminData = {
  preview: boolean;
  payments: string;
  shipping: string;
  products: Product[];
  inventory: InventoryItem[];
  discounts: DiscountCode[];
  content: HomeContent;
  orders: Order[];
  messages: ContactMessage[];
  customers: CustomerRow[];
  stats: { revenue: number; orders: number; pending: number; lowStock: number };
};

const sections = ["Overview", "Orders", "Fragrances", "Stock", "Customers", "Codes", "Homepage", "Messages"] as const;
type Section = (typeof sections)[number];

function lists(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function AdminDashboard() {
  const shop = useShop();
  const [section, setSection] = useState<Section>("Overview");
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<Product | null>(null);
  const [families, setFamilies] = useState("");
  const [notes, setNotes] = useState({ top: "", heart: "", base: "" });

  async function load() {
    try {
      const response = await shop.authFetch("/api/admin", { signal: AbortSignal.timeout(8000) });
      const body = await response.json();
      if (!response.ok) {
        setError(body.error || "The atelier could not be opened.");
        return;
      }
      setData(body as AdminData);
      setError("");
    } catch {
      setError("The atelier could not be opened.");
    }
  }

  useEffect(() => {
    if (!shop.authReady || !shop.user?.admin) return;
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
    // load uses the latest authFetch; authReady gates the first call.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.authReady, shop.user?.admin]);

  async function save(path: string, payload: unknown, ok: string) {
    setNotice("");
    setError("");
    const response = await shop.authFetch(path, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error || "Could not save.");
      return;
    }
    setNotice(ok);
    await load();
  }

  if (!shop.authReady || (shop.user && !shop.profileReady)) return <p className="px-6 py-20">Opening the atelier…</p>;
  if (!shop.user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <h1 className="font-serif text-5xl">The atelier is locked.</h1>
        {shop.authError ? <p className="mt-4 text-sm text-red-800">{shop.authError}</p> : null}
        <div className="mt-6 flex flex-wrap gap-4">
          <Link href="/account?next=/admin" className="text-[11px] uppercase tracking-[0.18em]">
            Sign in
          </Link>
          {shop.authError ? (
            <button type="button" className="text-[11px] uppercase tracking-[0.18em] text-muted" onClick={() => void shop.retryAuth()}>
              Try again
            </button>
          ) : null}
        </div>
      </div>
    );
  }
  if (shop.authError && !shop.user.admin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <h1 className="font-serif text-5xl">The atelier could not be opened.</h1>
        <p className="mt-4 text-sm text-red-800">{shop.authError}</p>
        <button type="button" className="mt-6 text-[11px] uppercase tracking-[0.18em]" onClick={() => void shop.retryAuth()}>
          Try again
        </button>
      </div>
    );
  }
  if (!shop.user.admin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <h1 className="font-serif text-5xl">This desk is for the house.</h1>
        <p className="mt-4 text-muted">Sign in with an allowlisted email.</p>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="px-6 py-20">
        <p>{error || "Loading the books…"}</p>
        {error ? (
          <button type="button" className="mt-4 text-[11px] uppercase tracking-[0.18em]" onClick={() => void load()}>
            Try again
          </button>
        ) : null}
      </div>
    );
  }

  function edit(product: Product) {
    setDraft(structuredClone(product));
    setFamilies(product.families.join(", "));
    setNotes({ top: product.notes.top.join(", "), heart: product.notes.heart.join(", "), base: product.notes.base.join(", ") });
    setSection("Fragrances");
  }

  function blank(): Product {
    const id = `aura-${crypto.randomUUID().slice(0, 8)}`;
    return {
      id,
      slug: id,
      position: data!.products.length,
      name: "AURA NEW",
      epithet: "NEW",
      tagline: "Held for later.",
      description: "A new fragrance, kept off the shop until it is safety-checked.",
      story: "",
      families: ["Fresh"],
      notes: { top: ["Bergamot"], heart: ["Jasmine"], base: ["Musk"] },
      sizes: [
        {
          id: "10ml",
          label: "10 ml",
          volumeMl: 10,
          priceInr: 150,
          priceIsPlaceholder: true,
          priceNote: "Placeholder price until confirmed.",
          sku: `${id.toUpperCase()}-10`,
          stock: 0,
          active: true,
        },
      ],
      active: false,
      safetyChecked: false,
      comingSoon: true,
      image: "/products/aura-still.jpg",
      imageAlt: "Placeholder bottle for a new AURA fragrance.",
      accent: "#0B1424",
      ingredients: "Alcohol denat., parfum (fragrance), aqua.",
      safety: SAFETY_COPY,
    };
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[12rem_1fr]">
      <div>
        <p className="eyebrow text-muted">Atelier</p>
        <h1 className="mt-2 font-serif text-4xl">AURA</h1>
        <label className="mt-4 block lg:hidden" htmlFor="section">
          <span className="sr-only">Section</span>
          <Select id="section" value={section} onChange={(event) => setSection(event.target.value as Section)}>
            {sections.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
        </label>
        <nav className="mt-6 hidden flex-col gap-2 lg:flex" aria-label="Atelier">
          {sections.map((item) => (
            <button key={item} type="button" onClick={() => setSection(item)} className={`text-left text-sm ${section === item ? "text-ink" : "text-muted"}`}>
              {item}
            </button>
          ))}
        </nav>
      </div>
      <div>
        {error ? <p className="mb-4 text-sm text-red-800">{error}</p> : null}
        {notice ? <p className="mb-4 text-sm text-muted">{notice}</p> : null}
        {section === "Overview" ? <Overview data={data} /> : null}
        {section === "Orders" ? (
          <Orders
            orders={data.orders}
            onChange={async (order, status, book) => {
              const response = await shop.authFetch("/api/admin/orders", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: order.id, fulfilmentStatus: status, action: book ? "book" : "status" }),
              });
              const body = await response.json();
              if (!response.ok) setError(body.error || "Could not update the order.");
              else await load();
            }}
            onNotify={async (order) => {
              setError("");
              setNotice("");
              const response = await shop.authFetch("/api/admin/orders", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: order.id, fulfilmentStatus: order.fulfilmentStatus, action: "notify" }),
              });
              const body = await response.json();
              if (!response.ok) setError(body.error || "The order email could not be sent.");
              else {
                setNotice("Order email sent.");
                await load();
              }
            }}
          />
        ) : null}
        {section === "Fragrances" ? (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {data.products.map((product) => (
                <button key={product.id} type="button" onClick={() => edit(product)} className="border border-line px-3 py-2 text-left text-sm">
                  {product.name}
                  <span className="mt-1 block text-xs text-muted">
                    {product.active && product.safetyChecked && !product.comingSoon ? "Listed" : product.comingSoon ? "Coming soon" : "Unlisted"}
                  </span>
                </button>
              ))}
              <Button
                variant="line"
                onClick={() => {
                  const product = blank();
                  edit(product);
                  setData({ ...data, products: [...data.products, product] });
                }}
              >
                New fragrance
              </Button>
            </div>
            {draft ? (
              <FragranceForm
                draft={draft}
                families={families}
                notes={notes}
                onDraft={setDraft}
                onFamilies={setFamilies}
                onNotes={setNotes}
                onUpload={async (file) => {
                  const body = new FormData();
                  body.set("file", file);
                  body.set("productId", draft.id);
                  const response = await shop.authFetch("/api/admin/upload", { method: "POST", body });
                  const payload = await response.json();
                  if (!response.ok) {
                    setError(payload.error || "Upload failed.");
                    return;
                  }
                  setDraft({ ...draft, image: payload.url });
                }}
                onSave={() => {
                  const next = data.products.map((product) =>
                    product.id === draft.id
                      ? { ...draft, families: lists(families), notes: { top: lists(notes.top), heart: lists(notes.heart), base: lists(notes.base) } }
                      : product,
                  );
                  const exists = data.products.some((product) => product.id === draft.id);
                  void save("/api/admin/products", { products: exists ? next : [...next, draft] }, "Fragrance saved.");
                }}
                onDelete={() => {
                  void save("/api/admin/products", { products: data.products.filter((product) => product.id !== draft.id) }, "Fragrance removed.");
                  setDraft(null);
                }}
              />
            ) : (
              <p className="text-muted">Choose a fragrance to edit its price, stock, photograph, and whether it is listed.</p>
            )}
          </div>
        ) : null}
        {section === "Stock" ? (
          <Stock
            items={data.inventory}
            onSave={(inventory) => void save("/api/admin/inventory", { inventory }, "Stock saved.")}
          />
        ) : null}
        {section === "Customers" ? <Customers customers={data.customers} /> : null}
        {section === "Codes" ? <Codes discounts={data.discounts} onSave={(discounts) => void save("/api/admin/discounts", { discounts }, "Codes saved.")} /> : null}
        {section === "Homepage" ? <Homepage content={data.content} onSave={(content) => void save("/api/admin/content", content, "Homepage saved.")} /> : null}
        {section === "Messages" ? <Messages messages={data.messages} /> : null}
      </div>
    </div>
  );
}

function Overview({ data }: { data: AdminData }) {
  const cards = [
    ["Revenue", formatInr(data.stats.revenue)],
    ["Orders", String(data.stats.orders)],
    ["Pending", String(data.stats.pending)],
    ["Low stock", String(data.stats.lowStock)],
  ];
  return (
    <div>
      <p className="text-sm text-muted">
        {data.preview ? "Preview data, stored on this server." : "Live Firebase."} Payments: {data.payments}. Shipping: {data.shipping}.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="border border-line bg-paper p-4">
            <p className="eyebrow text-muted">{label}</p>
            <p className="mt-3 font-sans text-4xl tabular-nums">{value}</p>
          </div>
        ))}
      </div>
      <h2 className="mt-10 font-serif text-3xl">Needs a reorder</h2>
      <ul className="mt-4 space-y-2 text-sm">
        {data.inventory.filter((item) => item.quantity <= item.reorderAt).map((item) => (
          <li key={item.id}>
            {item.name}: {item.quantity} {item.unit}, reorder at {item.reorderAt}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Orders({
  orders,
  onChange,
  onNotify,
}: {
  orders: Order[];
  onChange: (order: Order, status: FulfilmentStatus, book: boolean) => void;
  onNotify: (order: Order) => void;
}) {
  if (!orders.length) return <p className="text-muted">No orders yet.</p>;
  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <article key={order.id} className="border border-line p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-medium">{order.id}</h2>
            <p className="tabular-nums">{formatInr(order.total)}</p>
          </div>
          <p className="mt-1 text-sm text-muted">
            {order.address.fullName} · {order.email} · {order.phone} · {formatWhen(order.createdAt)}
          </p>
          <p className="mt-2 text-sm">{order.items.map((item) => `${item.name} ${item.sizeLabel} × ${item.qty}`).join(", ")}</p>
          {order.review ? (
            <div className="mt-3 border-t border-line pt-3 text-sm leading-6">
              <p className="font-medium">Buyer rating</p>
              {order.review.ratings.length ? (
                <p>{order.review.ratings.map((entry) => `${entry.name}: ${entry.rating} / 5`).join(" · ")}</p>
              ) : null}
              {order.review.feedback ? <p className="mt-1">Feedback: {order.review.feedback}</p> : null}
              {order.review.recommendations ? <p className="mt-1">Recommendations: {order.review.recommendations}</p> : null}
            </div>
          ) : null}
          <p className="mt-2 text-sm">
            {order.paymentStatus === "paid" ? "Paid" : "Awaiting payment"} · {order.paymentMethod === "preview" ? "Preview payment" : "Razorpay"} · {order.shipment?.awb ? `Waybill ${order.shipment.awb}` : "No waybill yet"}
            {shipmentTrackUrl(order.shipment) ? (
              <>
                {" "}
                ·{" "}
                <a className="underline" href={shipmentTrackUrl(order.shipment)} target="_blank" rel="noreferrer">
                  Track
                </a>
              </>
            ) : null}
            {order.shipment?.courier ? ` · ${order.shipment.courier}` : ""}
            {order.shipment?.mock ? " · preview" : ""}
          </p>
          {order.shipment?.error ? <p className="mt-1 text-sm text-red-800">{order.shipment.error}</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <label className="sr-only" htmlFor={`status-${order.id}`}>
              Status for {order.id}
            </label>
            <Select
              id={`status-${order.id}`}
              value={order.fulfilmentStatus}
              onChange={(event) => onChange(order, event.target.value as FulfilmentStatus, false)}
              className="w-auto"
            >
              <option value="processing">Processing</option>
              <option value="dispatched">Dispatched</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </Select>
            <Button variant="line" onClick={() => onChange(order, "dispatched", true)}>
              Book shipment
            </Button>
            {order.shipment?.error && !order.shipment.awb ? (
              <Button variant="line" onClick={() => onChange(order, order.fulfilmentStatus, true)}>
                Retry shipment
              </Button>
            ) : null}
            {order.paymentStatus === "paid" ? (
              <Button variant="line" onClick={() => onNotify(order)}>
                Resend order email
              </Button>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  );
}

function FragranceForm({
  draft,
  families,
  notes,
  onDraft,
  onFamilies,
  onNotes,
  onUpload,
  onSave,
  onDelete,
}: {
  draft: Product;
  families: string;
  notes: { top: string; heart: string; base: string };
  onDraft: (product: Product) => void;
  onFamilies: (value: string) => void;
  onNotes: (value: { top: string; heart: string; base: string }) => void;
  onUpload: (file: File) => void;
  onSave: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="space-y-4 border border-line p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="pname">
          <Input id="pname" value={draft.name} onChange={(event) => onDraft({ ...draft, name: event.target.value })} />
        </Field>
        <Field label="Epithet" htmlFor="epithet">
          <Input id="epithet" value={draft.epithet} onChange={(event) => onDraft({ ...draft, epithet: event.target.value })} />
        </Field>
        <Field label="Slug" htmlFor="slug">
          <Input id="slug" value={draft.slug} onChange={(event) => onDraft({ ...draft, slug: event.target.value })} />
        </Field>
        <Field label="Tagline" htmlFor="tagline">
          <Input id="tagline" value={draft.tagline} onChange={(event) => onDraft({ ...draft, tagline: event.target.value })} />
        </Field>
      </div>
      <Field label="Description" htmlFor="description">
        <Textarea id="description" value={draft.description} onChange={(event) => onDraft({ ...draft, description: event.target.value })} />
      </Field>
      <Field label="Families" htmlFor="families" hint="Comma separated.">
        <Input id="families" value={families} onChange={(event) => onFamilies(event.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        {(["top", "heart", "base"] as const).map((tier) => (
          <Field key={tier} label={`${tier} notes`} htmlFor={tier}>
            <Input id={tier} value={notes[tier]} onChange={(event) => onNotes({ ...notes, [tier]: event.target.value })} />
          </Field>
        ))}
      </div>
      <Field label="Ingredients" htmlFor="ingredients" hint="Admin only. Not shown on public product pages or the shop catalog.">
        <Textarea
          id="ingredients"
          value={draft.ingredients}
          onChange={(event) => onDraft({ ...draft, ingredients: event.target.value })}
        />
      </Field>
      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={draft.active} onChange={(event) => onDraft({ ...draft, active: event.target.checked })} /> Listed
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={draft.safetyChecked} onChange={(event) => onDraft({ ...draft, safetyChecked: event.target.checked })} /> Safety-checked
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={draft.comingSoon} onChange={(event) => onDraft({ ...draft, comingSoon: event.target.checked })} /> Coming soon
        </label>
      </div>
      <p className="text-xs text-muted">Buyable when Listed and Safety-checked are on and Coming soon is off. Coming soon teases the bottle without Add to bag.</p>
      <Field label="Image URL" htmlFor="image">
        <Input id="image" value={draft.image} onChange={(event) => onDraft({ ...draft, image: event.target.value })} />
      </Field>
      <Field label="Replace photograph" htmlFor="file" hint="JPG, PNG, or WebP under 1.5 MB. Drop a file in public/products to replace the seed shots.">
        <input
          id="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onUpload(file);
          }}
        />
      </Field>
      <div className="space-y-3">
        {draft.sizes.map((size, index) => (
          <div key={size.id} className="grid gap-3 border border-line p-3 sm:grid-cols-4">
            <Field label="Size" htmlFor={`size-${index}`}>
              <Input
                id={`size-${index}`}
                value={size.label}
                onChange={(event) => {
                  const sizes = draft.sizes.slice();
                  sizes[index] = { ...size, label: event.target.value };
                  onDraft({ ...draft, sizes });
                }}
              />
            </Field>
            <Field label="Price INR" htmlFor={`price-${index}`}>
              <Input
                id={`price-${index}`}
                type="number"
                value={size.priceInr}
                onChange={(event) => {
                  const sizes = draft.sizes.slice();
                  sizes[index] = { ...size, priceInr: Number(event.target.value) };
                  onDraft({ ...draft, sizes });
                }}
              />
            </Field>
            <Field label="Stock" htmlFor={`stock-${index}`}>
              <Input
                id={`stock-${index}`}
                type="number"
                value={size.stock}
                onChange={(event) => {
                  const sizes = draft.sizes.slice();
                  sizes[index] = { ...size, stock: Number(event.target.value) };
                  onDraft({ ...draft, sizes });
                }}
              />
            </Field>
            <label className="mt-7 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={size.priceIsPlaceholder}
                onChange={(event) => {
                  const sizes = draft.sizes.slice();
                  sizes[index] = {
                    ...size,
                    priceIsPlaceholder: event.target.checked,
                    priceNote: event.target.checked ? "Placeholder price until confirmed." : "Confirmed 10 ml price.",
                  };
                  onDraft({ ...draft, sizes });
                }}
              />
              Placeholder price
            </label>
          </div>
        ))}
      </div>
      {draft.sizes.some((size) => size.priceIsPlaceholder) ? <p className="text-sm text-gold">A size is still marked as a placeholder price.</p> : null}
      <div className="flex flex-wrap gap-3">
        <Button onClick={onSave}>Save fragrance</Button>
        <Button variant="line" onClick={onDelete}>
          Delete
        </Button>
      </div>
    </div>
  );
}

function Stock({ items, onSave }: { items: InventoryItem[]; onSave: (items: InventoryItem[]) => void }) {
  const [rows, setRows] = useState(items);
  const [source, setSource] = useState(items);
  if (source !== items) {
    setSource(items);
    setRows(items);
  }
  return (
    <div className="space-y-4">
      {rows.map((item, index) => {
        const low = item.quantity <= item.reorderAt;
        return (
          <div key={item.id} className={`grid gap-3 border p-3 sm:grid-cols-4 ${low ? "border-gold" : "border-line"}`}>
            <div>
              <p className="font-medium">{item.name}</p>
              <p className="text-xs text-muted">{item.sku}</p>
              {low ? <p className="text-xs text-gold">Low stock</p> : null}
            </div>
            <Field label="Quantity" htmlFor={`qty-${item.id}`}>
              <Input
                id={`qty-${item.id}`}
                type="number"
                value={item.quantity}
                onChange={(event) => {
                  const next = rows.slice();
                  next[index] = { ...item, quantity: Number(event.target.value) };
                  setRows(next);
                }}
              />
            </Field>
            <Field label="Reorder at" htmlFor={`re-${item.id}`}>
              <Input
                id={`re-${item.id}`}
                type="number"
                value={item.reorderAt}
                onChange={(event) => {
                  const next = rows.slice();
                  next[index] = { ...item, reorderAt: Number(event.target.value) };
                  setRows(next);
                }}
              />
            </Field>
            <p className="text-sm text-muted sm:mt-7">{item.note}</p>
          </div>
        );
      })}
      <Button
        variant="line"
        onClick={() =>
          setRows([
            ...rows,
            { id: `pkg-${crypto.randomUUID().slice(0, 6)}`, name: "New supply", sku: "PKG-NEW", kind: "packaging", quantity: 0, reorderAt: 10, unit: "pieces", note: "" },
          ])
        }
      >
        Add supply
      </Button>
      <Button onClick={() => onSave(rows)}>Save stock</Button>
    </div>
  );
}

function Customers({ customers }: { customers: CustomerRow[] }) {
  if (!customers.length) return <p className="text-muted">No customers yet.</p>;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {customers.map((customer) => (
        <li key={customer.email} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
          <span>
            {customer.name}
            <span className="block text-muted">{customer.email}{customer.phone ? ` · ${customer.phone}` : ""}</span>
          </span>
          <span>
            {customer.orders} orders · {formatInr(customer.spend)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Codes({ discounts, onSave }: { discounts: DiscountCode[]; onSave: (discounts: DiscountCode[]) => void }) {
  const [rows, setRows] = useState(discounts);
  const [source, setSource] = useState(discounts);
  if (source !== discounts) {
    setSource(discounts);
    setRows(discounts);
  }
  return (
    <div className="space-y-4">
      {rows.map((code, index) => (
        <div key={`${code.code}-${index}`} className="grid gap-3 border border-line p-3 sm:grid-cols-2">
          <Field label="Code" htmlFor={`code-${index}`}>
            <Input id={`code-${index}`} value={code.code} onChange={(event) => update(index, { ...code, code: event.target.value.toUpperCase() })} />
          </Field>
          <Field label="Label" htmlFor={`label-${index}`}>
            <Input id={`label-${index}`} value={code.label} onChange={(event) => update(index, { ...code, label: event.target.value })} />
          </Field>
          <Field label="Type" htmlFor={`type-${index}`}>
            <Select id={`type-${index}`} value={code.type} onChange={(event) => update(index, { ...code, type: event.target.value as DiscountCode["type"] })}>
              <option value="percent">Percent</option>
              <option value="flat">Flat rupees</option>
            </Select>
          </Field>
          <Field label="Value" htmlFor={`value-${index}`}>
            <Input id={`value-${index}`} type="number" value={code.value} onChange={(event) => update(index, { ...code, value: Number(event.target.value) })} />
          </Field>
          <Field label="Minimum subtotal" htmlFor={`min-${index}`}>
            <Input id={`min-${index}`} type="number" value={code.minSubtotal} onChange={(event) => update(index, { ...code, minSubtotal: Number(event.target.value) })} />
          </Field>
          <label className="mt-7 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={code.active} onChange={(event) => update(index, { ...code, active: event.target.checked })} /> Active
          </label>
        </div>
      ))}
      <Button
        variant="line"
        onClick={() => setRows([...rows, { code: "NEWCODE", type: "percent", value: 10, active: false, minSubtotal: 0, label: "New code" }])}
      >
        Add code
      </Button>
      <Button onClick={() => onSave(rows)}>Save codes</Button>
    </div>
  );

  function update(index: number, next: DiscountCode) {
    const copy = rows.slice();
    copy[index] = next;
    setRows(copy);
  }
}

function Homepage({ content, onSave }: { content: HomeContent; onSave: (content: HomeContent) => void }) {
  const [form, setForm] = useState(content);
  const [source, setSource] = useState(content);
  if (source !== content) {
    setSource(content);
    setForm(content);
  }
  const fields: Array<keyof HomeContent> = ["heroLine", "tagline", "cta", "announcement", "storyTitle", "storyTeaser"];
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(form);
      }}
    >
      {fields.map((key) => (
        <Field key={key} label={key} htmlFor={key}>
          {key === "storyTeaser" ? (
            <Textarea id={key} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
          ) : (
            <Input id={key} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
          )}
        </Field>
      ))}
      <Button type="submit">Save homepage</Button>
    </form>
  );
}

function Messages({ messages }: { messages: ContactMessage[] }) {
  if (!messages.length) return <p className="text-muted">No messages yet.</p>;
  const ranked = [...messages].sort((left, right) => Number(Boolean(right.fromBuyer)) - Number(Boolean(left.fromBuyer)));
  return (
    <div className="space-y-4">
      {ranked.map((message) => (
        <article key={message.id} className="border border-line p-4">
          <p className="font-medium">
            {message.name}
            {message.fromBuyer ? " · Buyer feedback" : message.kind === "feedback" ? " · Feedback" : ""}
          </p>
          <p className="text-sm text-muted">
            {message.email}
            {message.phone ? ` · ${message.phone}` : ""}
            {message.fragrance ? ` · ${message.fragrance}` : ""}
            {message.orderId ? ` · ${message.orderId}` : ""} · {formatWhen(message.createdAt)}
          </p>
          <p className="mt-3 text-sm leading-6">{message.message}</p>
        </article>
      ))}
    </div>
  );
}
