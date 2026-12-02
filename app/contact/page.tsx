import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = { title: "Contact", description: "Write to the AURA house." };

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <p className="eyebrow text-muted">Contact</p>
      <h1 className="mt-3 font-serif text-6xl">Write to the house.</h1>
      <p className="mt-4 text-muted">Orders, damaged parcels, and questions about a fragrance. Messages are kept for the atelier.</p>
      <ContactForm />
    </div>
  );
}
