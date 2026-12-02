"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type { CartLine, PublicCatalog, SessionUser } from "@/lib/types";

const CART_KEY = "aura.cart.v1";

type ShopValue = PublicCatalog & {
  authReady: boolean;
  user: SessionUser | null;
  cart: CartLine[];
  cartCount: number;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  addToCart: (line: CartLine, name: string) => void;
  setQty: (productId: string, sizeId: string, qty: number) => void;
  removeLine: (productId: string, sizeId: string) => void;
  clearPurchased: (lines: CartLine[]) => void;
};

const ShopContext = createContext<ShopValue | null>(null);

function readCart(): CartLine[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY) || "[]") as CartLine[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((line) => line && typeof line.productId === "string" && typeof line.sizeId === "string" && line.qty > 0 && line.qty <= 5);
  } catch {
    return [];
  }
}

export function Providers({ initial, children }: { initial: PublicCatalog; children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartReady, setCartReady] = useState(false);

  const authFetch = useCallback(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (!initial.preview) {
        const { clientAuth } = await import("@/lib/firebase-client");
        const current = clientAuth().currentUser;
        if (current) headers.set("Authorization", `Bearer ${await current.getIdToken()}`);
      }
      return fetch(input, { ...init, headers });
    },
    [initial.preview],
  );

  const refreshUser = useCallback(async () => {
    const response = await authFetch("/api/auth/me");
    const data = (await response.json()) as { user?: SessionUser | null };
    setUser(data.user ?? null);
    setAuthReady(true);
  }, [authFetch]);

  useEffect(() => {
    if (initial.preview) {
      void refreshUser();
      return;
    }
    let unsub = () => {};
    let active = true;
    void (async () => {
      const [{ onAuthStateChanged }, { clientAuth }] = await Promise.all([import("firebase/auth"), import("@/lib/firebase-client")]);
      if (!active) return;
      unsub = onAuthStateChanged(clientAuth(), () => {
        void refreshUser();
      });
    })();
    return () => {
      active = false;
      unsub();
    };
  }, [initial.preview, refreshUser]);

  useEffect(() => {
    setCart(readCart());
    setCartReady(true);
  }, []);

  useEffect(() => {
    if (cartReady) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, cartReady]);

  const value = useMemo<ShopValue>(
    () => ({
      ...initial,
      authReady,
      user,
      cart,
      cartCount: cart.reduce((sum, line) => sum + line.qty, 0),
      refreshUser,
      authFetch,
      async signOut() {
        if (!initial.preview) {
          const [{ signOut }, { clientAuth }] = await Promise.all([import("firebase/auth"), import("@/lib/firebase-client")]);
          await signOut(clientAuth());
        }
        await fetch("/api/auth/signout", { method: "POST" });
        setUser(null);
      },
      addToCart(line, name) {
        setCart((current) => {
          const index = current.findIndex((item) => item.productId === line.productId && item.sizeId === line.sizeId);
          if (index < 0) return [...current, line];
          const next = [...current];
          next[index] = { ...next[index], qty: Math.min(5, next[index].qty + line.qty) };
          return next;
        });
        toast.success("Added to the bag", { description: name });
      },
      setQty(productId, sizeId, qty) {
        setCart((current) => current.map((line) => (line.productId === productId && line.sizeId === sizeId ? { ...line, qty } : line)));
      },
      removeLine(productId, sizeId) {
        setCart((current) => current.filter((line) => !(line.productId === productId && line.sizeId === sizeId)));
      },
      clearPurchased(lines) {
        setCart((current) => current.filter((line) => !lines.some((bought) => bought.productId === line.productId && bought.sizeId === line.sizeId)));
      },
    }),
    [authFetch, authReady, cart, initial, refreshUser, user],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const value = useContext(ShopContext);
  if (!value) throw new Error("Shop context is missing.");
  return value;
}
