"use client";

import Link from "next/link";
import { useState } from "react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Wordmark } from "@/components/logo";
import { Sheet } from "@/components/ui";
import { useShop } from "@/components/shop-context";

const links = [
  { href: "/shop", label: "Shop" },
  { href: "/story", label: "Our Story" },
  { href: "/faq", label: "FAQ" },
  { href: "/feedback", label: "Feedback" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ admin = false }: { admin?: boolean }) {
  const shop = useShop();
  const [open, setOpen] = useState(false);
  const count = shop.cartCount;

  return (
    <header className="sticky top-0 z-40">
      {shop.preview ? (
        <p className="bg-navy px-4 py-2 text-center text-[11px] tracking-[0.14em] text-silver uppercase">
          Preview mode · payments and shipping are simulated until the keys are connected
        </p>
      ) : null}
      <div className="border-b border-line bg-ice/95 shadow-[0_1px_0_rgba(154,123,60,0.28)] backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="text-navy" aria-label="AURA home">
            <Wordmark />
          </Link>
          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="text-[11px] uppercase tracking-[0.2em] text-muted hover:text-ink">
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3 sm:gap-4">
            <LanguageSwitcher compact />
            <Link href="/track" className="hidden text-[11px] uppercase tracking-[0.2em] text-muted hover:text-ink sm:inline">
              Track
            </Link>
            <Link href={!shop.authReady || !shop.user?.admin ? "/account" : "/admin"} className="text-[11px] uppercase tracking-[0.2em] text-muted hover:text-ink">
              {!shop.authReady ? "Account" : admin ? "Atelier" : shop.user ? "Account" : "Sign in"}
            </Link>
            <Link href="/cart" className="text-[11px] uppercase tracking-[0.2em] text-ink" aria-label={count ? `Bag, ${count} items` : "Bag"}>
              Bag{count ? ` ${count}` : ""}
            </Link>
            <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center text-[11px] uppercase tracking-[0.2em] md:hidden" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(true)}>
              Menu
            </button>
          </div>
        </div>
      </div>
      <Sheet open={open} onOpenChange={setOpen} title="Menu">
        <nav id="mobile-menu" className="flex flex-col gap-5" aria-label="Mobile">
          {links.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className="font-serif text-4xl">
              {link.label}
            </Link>
          ))}
          <LanguageSwitcher />
          <Link href="/track" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center text-[11px] uppercase tracking-[0.2em] text-muted">
            Track an order
          </Link>
        </nav>
      </Sheet>
    </header>
  );
}
