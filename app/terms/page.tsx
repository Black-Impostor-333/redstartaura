import type { Metadata } from "next";
import { Policy } from "@/components/policy";
import { listedShopPricesCopy } from "@/lib/temporary-sale";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Terms", description: "Terms for shopping with AURA in India." };

export default function TermsPage() {
  return (
    <Policy title="Terms" lede="By placing an order you are buying from AURA, for personal use, in India.">
      <p>The shop lists AURA eaux de parfum only. A product appears when it is marked active and safety-checked. Descriptions and notes are an honest account of the scent. They are not a medical claim.</p>
      <p>Prices are in INR and include applicable taxes. A price marked as a placeholder in the atelier is not a confirmed retail price and that fragrance is kept off the shop. {listedShopPricesCopy()} Prices are for 10 ml.</p>
      <p>An order is accepted when payment succeeds. Razorpay processes the payment. If the keys are absent, preview mode records the order without taking money. Title passes when the parcel is delivered.</p>
      <p>Until 10 January 2027, select three bottles and save ₹30, or select six and save ₹60. The better quantity offer applies once, automatically. Discount codes apply once, to the merchandise, and only when they are active and the minimum is met. They cannot be exchanged for cash.</p>
      <p>These terms are governed by the laws of India. The domain and the registered office will be added when they are decided. Until then, reach the house through the contact form.</p>
    </Policy>
  );
}
