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
      <p>We ship to serviceable Indian pincodes. Checkout checks the pincode before payment. With Delhivery connected, that check uses live coverage and the order is booked after payment, with a waybill when Delhivery assigns one. Without that token, the shop uses a preview courier and a preview airway bill so the flow can be tried end to end.</p>
      <p>Shipping is calculated at checkout from your pincode. When Delhivery quotes both Express and Surface, you can pick the faster lane or the standard one; the charge for that plan is added to the total before you pay. Express is usually about two to three working days after dispatch; Surface is usually about three to five.</p>
      <h2 className="font-serif text-3xl">Returns</h2>
      <p>Unopened bottles may be returned within 7 days of delivery. Opened fragrances are final sale. If the parcel arrives damaged, leaking, or incorrect, contact us with the order id and we will replace the bottle or refund the payment, including shipping.</p>
      <p>Refunds, when a real Razorpay payment was taken, go back to that payment method. Write through the contact form and include the order id.</p>
    </Policy>
  );
}
