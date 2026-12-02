import type { Metadata } from "next";
import { Policy } from "@/components/policy";

export const metadata: Metadata = {
  title: "Shipping and returns",
  description: "How AURA ships 10 ml eaux de parfum across India, and how returns work.",
};

export default function ShippingPage() {
  return (
    <Policy title="Shipping and returns" lede="Small parcels, prepaid, sent across India.">
      <h2 className="font-serif text-3xl">Shipping</h2>
      <p>We ship to serviceable Indian pincodes. Checkout checks the pincode before payment. With Shiprocket connected, that check uses live courier coverage and the order is booked for pickup after payment, with an airway bill when the courier assigns one. Without those keys, the shop uses a preview courier and a preview airway bill so the flow can be tried end to end.</p>
      <p>Shipping is ₹49 below ₹399 and complimentary from ₹399. A live Shiprocket quote replaces the ₹49 figure when it is higher, and is still waived once the order reaches ₹399. Most deliveries take three to seven working days after dispatch.</p>
      <h2 className="font-serif text-3xl">Returns</h2>
      <p>Unopened bottles may be returned within 7 days of delivery. Opened fragrances are final sale. If the parcel arrives damaged, leaking, or incorrect, contact us with the order id and we will replace the bottle or refund the payment, including shipping.</p>
      <p>Refunds, when a real Razorpay payment was taken, go back to that payment method. Write through the contact form and include the order id.</p>
    </Policy>
  );
}
