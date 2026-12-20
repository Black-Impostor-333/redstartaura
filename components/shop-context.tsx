"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { friendlyAuthError, firebaseAuthCode } from "@/lib/auth-errors";
import { trackAddToCart } from "@/lib/meta-pixel";
import { cartLineKey, lineUnitPrice } from "@/lib/premium-bottle";
import { withTemporarySalePrices } from "@/lib/temporary-sale";
import type { CartLine, PublicCatalog, SessionUser } from "@/lib/types";

const CART_KEY = "aura.cart.v2";

type ShopValue = PublicCatalog & {
  authReady: boolean;
  profileReady: boolean;
  authError: string;
  user: SessionUser | null;
  cart: CartLine[];
  cartCount: number;
  refreshUser: () => Promise<void>;
  retryAuth: () => Promise<void>;
  adoptSession: (user: SessionUser) => void;
  signOut: () => Promise<void>;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  addToCart: (line: CartLine, name: string) => void;
  setQty: (line: Pick<CartLine, "productId" | "sizeId" | "premiumBottle">, qty: number) => void;
  removeLine: (line: Pick<CartLine, "productId" | "sizeId" | "premiumBottle">) => void;
  clearPurchased: (lines: CartLine[]) => void;
};

const ShopContext = createContext<ShopValue | null>(null);

function readCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(CART_KEY) || localStorage.getItem("aura.cart.v1") || "[]";
    const parsed = JSON.parse(raw) as CartLine[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((line) => line && typeof line.productId === "string" && typeof line.sizeId === "string" && line.qty > 0 && line.qty <= 5)
      .map((line) => ({
        productId: line.productId,
        sizeId: line.sizeId,
        qty: line.qty,
        premiumBottle: Boolean(line.premiumBottle) || undefined,
      }));
  } catch {
    return [];
  }
}

function weakAccountName(name: string, email: string) {
  const local = email.split("@")[0] ?? "";
  return !name.trim() || name.trim() === local;
}

function mergeProfile(current: SessionUser | null, next: SessionUser): SessionUser {
  if (!current || current.id !== next.id) return next;
  const name = weakAccountName(next.name, next.email) && !weakAccountName(current.name, current.email) ? current.name : next.name;
  return { ...next, name, phone: next.phone || current.phone };
}

function firebaseSession(user: { uid: string; email: string | null; displayName: string | null; phoneNumber: string | null }): SessionUser {
  return {
    id: user.uid,
    email: user.email || "",
    name: user.displayName || user.email?.split("@")[0] || "",
    phone: user.phoneNumber || "",
    admin: false,
  };
}

export function Providers({ initial, children }: { initial: PublicCatalog; children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [authError, setAuthError] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [pricedAt, setPricedAt] = useState(() => Date.now());
  const settled = useRef(false);
  const signedIn = useRef(false);
  const refreshGen = useRef(0);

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

  const adoptSession = useCallback((next: SessionUser) => {
    signedIn.current = true;
    setAuthReady(true);
    setUser((current) => (current?.id === next.id ? { ...next, admin: current.admin || next.admin } : next));
  }, []);

  const refreshUser = useCallback(async () => {
    const gen = ++refreshGen.current;
    try {
      const response = await authFetch("/api/auth/me", { signal: AbortSignal.timeout(8000) });
      const data = (await response.json()) as { user?: SessionUser | null; error?: string };
      if (gen !== refreshGen.current) return;
      if (!response.ok) throw new Error(data.error || "Could not open the account.");
      settled.current = true;
      if (data.user) {
        setUser((current) => mergeProfile(current, data.user as SessionUser));
        signedIn.current = true;
        setAuthError("");
      } else if (!signedIn.current) {
        setUser(null);
        setAuthError("");
      } else {
        setAuthError("We couldn't confirm your sign-in. Try again.");
      }
    } catch {
      if (gen !== refreshGen.current) return;
      if (signedIn.current || !settled.current) setAuthError("We couldn't confirm your sign-in. Try again.");
    } finally {
      if (gen !== refreshGen.current) return;
      settled.current = true;
      setProfileReady(true);
      setAuthReady(true);
    }
  }, [authFetch]);

  const retryAuth = useCallback(async () => {
    setAuthError("");
    setProfileReady(false);
    settled.current = false;
    await refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAuthReady(true);
      if (!settled.current) {
        setProfileReady(true);
        setAuthError("We couldn't confirm your sign-in. Try again.");
      }
    }, 8000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (initial.preview) {
      const timer = window.setTimeout(() => {
        void refreshUser();
      }, 0);
      return () => window.clearTimeout(timer);
    }
    let unsub = () => {};
    let active = true;
    void (async () => {
      const [{ onAuthStateChanged, getRedirectResult }, { clientAuth }] = await Promise.all([
        import("firebase/auth"),
        import("@/lib/firebase-client"),
      ]);
      if (!active) return;
      const auth = clientAuth();
      void getRedirectResult(auth).catch((error) => {
        const code = firebaseAuthCode(error);
        if (!code) return;
        setAuthReady(true);
        setProfileReady(true);
        setAuthError(friendlyAuthError(error));
      });
      unsub = onAuthStateChanged(auth, (fbUser) => {
        setAuthReady(true);
        if (!fbUser) {
          signedIn.current = false;
          settled.current = true;
          setUser(null);
          setProfileReady(true);
          setAuthError((current) => (current.startsWith("We couldn't confirm") ? "" : current));
          return;
        }
        adoptSession(firebaseSession(fbUser));
        setProfileReady(false);
        void refreshUser();
      });
    })().catch(() => {
      setAuthReady(true);
      setProfileReady(true);
      if (!settled.current) setAuthError("We couldn't confirm your sign-in. Try again.");
    });
    return () => {
      active = false;
      unsub();
    };
  }, [adoptSession, initial.preview, refreshUser]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCart(readCart());
      setCartReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (cartReady) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, cartReady]);

  useEffect(() => {
    const timer = window.setInterval(() => setPricedAt(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const products = useMemo(
    () => initial.products.map((product) => withTemporarySalePrices(product, pricedAt)),
    [initial.products, pricedAt],
  );

  const value = useMemo<ShopValue>(
    () => ({
      ...initial,
      products,
      authReady,
      profileReady,
      authError,
      user,
      cart,
      cartCount: cart.reduce((sum, line) => sum + line.qty, 0),
      refreshUser,
      retryAuth,
      adoptSession,
      authFetch,
      async signOut() {
        if (!initial.preview) {
          const [{ signOut }, { clientAuth }] = await Promise.all([import("firebase/auth"), import("@/lib/firebase-client")]);
          await signOut(clientAuth());
        }
        await fetch("/api/auth/signout", { method: "POST" });
        signedIn.current = false;
        settled.current = true;
        setUser(null);
        setAuthError("");
        setProfileReady(true);
        setAuthReady(true);
      },
      addToCart(line, name) {
        const incoming = { ...line, premiumBottle: Boolean(line.premiumBottle) || undefined };
        setCart((current) => {
          const index = current.findIndex((item) => cartLineKey(item) === cartLineKey(incoming));
          if (index < 0) return [...current, incoming];
          const next = [...current];
          next[index] = { ...next[index], qty: Math.min(5, next[index].qty + incoming.qty) };
          return next;
        });
        toast.success("Added to the bag", { description: name });
        const product = products.find((item) => item.id === incoming.productId);
        const size = product?.sizes.find((item) => item.id === incoming.sizeId);
        if (product && size) {
          trackAddToCart({
            id: product.id,
            name: product.name,
            value: lineUnitPrice(size.priceInr, incoming.premiumBottle),
            qty: incoming.qty,
          });
        }
      },
      setQty(target, qty) {
        setCart((current) => current.map((line) => (cartLineKey(line) === cartLineKey(target) ? { ...line, qty } : line)));
      },
      removeLine(target) {
        setCart((current) => current.filter((line) => cartLineKey(line) !== cartLineKey(target)));
      },
      clearPurchased(lines) {
        setCart((current) => current.filter((line) => !lines.some((bought) => cartLineKey(bought) === cartLineKey(line))));
      },
    }),
    [adoptSession, authError, authFetch, authReady, cart, initial, products, profileReady, refreshUser, retryAuth, user],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const value = useContext(ShopContext);
  if (!value) throw new Error("Shop context is missing.");
  return value;
}
