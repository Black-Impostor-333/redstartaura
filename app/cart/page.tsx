import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";

export const metadata: Metadata = { title: "Bag", description: "Your AURA bag." };

export default function CartPage() {
  return <CartView />;
}
