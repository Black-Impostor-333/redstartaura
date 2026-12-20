"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StickyBagBar } from "@/components/sticky-bag-bar";

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const admin = path.startsWith("/admin");
  return (
    <>
      <SiteHeader admin={admin} />
      <main id="main" className="flex-1">
        {children}
      </main>
      {admin ? null : <SiteFooter />}
      {admin ? null : <StickyBagBar />}
    </>
  );
}
