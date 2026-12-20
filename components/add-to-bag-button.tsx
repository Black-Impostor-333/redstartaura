"use client";

import { useState } from "react";
import { useShop } from "@/components/shop-context";
import { isListed, primarySize } from "@/lib/pricing";
import type { PublicProduct } from "@/lib/types";

export function AddToBagButton({ product, className = "" }: { product: PublicProduct; className?: string }) {
  const shop = useShop();
  const [added, setAdded] = useState(false);
  const live = shop.products.find((item) => item.id === product.id) ?? product;
  if (!isListed(live)) return null;
  const size = primarySize(live);
  const soldOut = !size || size.stock < 1;

  return (
    <button
      type="button"
      disabled={soldOut}
      className={`add-bag-btn ${added ? "is-added" : ""} ${className}`}
      onClick={() => {
        if (!size || soldOut) return;
        shop.addToCart({ productId: live.id, sizeId: size.id, qty: 1 }, live.name);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1600);
      }}
    >
      {soldOut ? "Currently unavailable" : added ? "Added to bag" : "Add to bag"}
    </button>
  );
}
