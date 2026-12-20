import type { Metadata } from "next";
import { FeedbackForm } from "@/components/feedback-form";
import { isShopVisible } from "@/lib/pricing";
import { publicCatalog } from "@/lib/server/commerce";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Feedback",
  description: "Tell AURA how a fragrance wore. We read each customer feedback and improve the next batch.",
};

export default async function FeedbackPage() {
  const { products } = await publicCatalog();
  const fragrances = products.filter(isShopVisible).map((product) => product.name);
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <p className="eyebrow text-muted">Feedback</p>
      <h1 className="mt-3 font-serif text-6xl">Help the next batch.</h1>
      <p className="mt-4 text-lg leading-8">
        We read each of our customer feedbacks and improve our products accordingly. Each batch is better than the previous one, and different.
      </p>
      <p className="mt-4 text-muted">
        Feedback from customers who have already purchased the product is more valuable than feedback from customers who have not. We still read every note. If you have bought from AURA, use the same email or phone as your order.
      </p>
      <p className="mt-4 text-muted">
        Tell us how the scent opened, how long it stayed, and what you would change. The atelier uses that note when the next batch is composed.
      </p>
      <FeedbackForm fragrances={fragrances} />
    </div>
  );
}
