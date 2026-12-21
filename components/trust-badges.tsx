"use client";

import { useShop } from "@/components/shop-context";

export function TrustBadges({ tone = "light" }: { tone?: "light" | "dark" }) {
  const shop = useShop();
  const payment =
    shop.payments === "razorpay" ? "Razorpay checkout · UPI, card, netbanking" : "Prepaid checkout · Razorpay when connected";
  const shipping =
    shop.shipping === "delhivery"
      ? "Delhivery live rates & tracking IDs"
      : "Delhivery rates & tracking IDs when connected";
  const dark = tone === "dark";

  return (
    <ul className={`trust-row ${dark ? "trust-row-dark" : ""}`} aria-label="Checkout and delivery">
      <li>{payment}</li>
      <li>{shipping}</li>
      <li>Ships across India</li>
    </ul>
  );
}
