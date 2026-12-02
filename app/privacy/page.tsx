import type { Metadata } from "next";
import { Policy } from "@/components/policy";

export const metadata: Metadata = { title: "Privacy", description: "How AURA handles names, contact details, and orders." };

export default function PrivacyPage() {
  return (
    <Policy title="Privacy" lede="We collect only what an order, an account, or a message needs.">
      <p>When you buy, we keep your name, email, phone, shipping address, and the bottles in the order. When you write to us, we keep that message. Accounts store a name, email, and optional phone.</p>
      <p>Payments are handled by Razorpay. We do not store card numbers. Shipping bookings, when connected, are sent to Shiprocket so a courier can collect the parcel. Accounts, when connected, are handled by Firebase Authentication, and orders live in Cloud Firestore.</p>
      <p>Until those services are connected, preview mode keeps the same records on the server that is running the shop. Do not use a real password you use elsewhere while the shop is in preview.</p>
      <p>We do not sell personal information. We share it with the payment and shipping providers that fulfil your order, and if the law requires it. You can ask for a copy or a correction through the contact form.</p>
      <p>This notice is written for customers in India and will be updated when the house has a registered address and a domain.</p>
    </Policy>
  );
}
