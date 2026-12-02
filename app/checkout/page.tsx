import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutView } from "@/components/checkout-view";

export const metadata: Metadata = { title: "Checkout", description: "Delivery and payment for AURA." };

export default function CheckoutPage() {
  return (
    <Suspense fallback={<p className="px-6 py-20">Opening checkout…</p>}>
      <CheckoutView />
    </Suspense>
  );
}
