import type { Metadata } from "next";
import { perfumeBatches, perfumeLongevity, stillOnSkin, zestOnSkin } from "@/components/perfume-care";
import { REMEMBERED_REPEAT_MESSAGE } from "@/lib/remembered";
import { listedShopPricesCopy } from "@/lib/temporary-sale";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Shipping, returns, and product questions for AURA eaux de parfum.",
};

function faqGroups() {
  return [
    {
      title: "Shipping",
      items: [
        ["Where do you ship?", "Across India. Enter your pincode at checkout, or on the fragrance page, and we check serviceability. When Delhivery is connected, that check and the waybill are live. Until then, a preview courier stands in."],
        ["How long does it take?", "Checkout offers Delhivery Express and Surface when both are available for your pincode. Express is usually about two to three working days; Surface is usually about three to five. The estimate is a guide, not a promise from the courier."],
        ["What does shipping cost?", "Shipping is calculated at checkout from your pincode for each delivery speed. The charge for the plan you choose is added to the total before you pay."],
        ["How do I track?", "Use the order id with the email or phone from checkout. The page shows the status, the airway bill, and the courier once a shipment exists."],
      ],
    },
    {
      title: "Returns",
      items: [
        ["Can I return a bottle?", "Unopened bottles can be returned within 7 days of delivery. Opened fragrances are final sale, for hygiene. If a bottle arrives damaged or is not what you ordered, write to us with the order id and we will replace it or refund it."],
        ["How do refunds work?", "Approved refunds go back to the original Razorpay payment. In preview mode no money moves."],
      ],
    },
    {
      title: "The fragrances",
      items: [
        ["What size is this?", "10 ml eau de parfum. The catalogue can hold other sizes later. Only sizes marked active are for sale."],
        ["Are the notes the ingredient list?", "No. Notes describe the scent. The carton carries the full ingredient list; we do not publish formula copy on the product pages. Every listed bottle is alcohol-based and for external use."],
        ["Why are some names missing?", `Midnight, Zest Cool, Zester, Still Exocool, Zest Ice, Ylang Mystique, Herbal Noir, Zest Enhanced, and Ocean Mist Enhanced are coming soon — visible in the shop, not buyable yet. Still Fresh, Luxe, and Still Dark stay unlisted until they are safety-checked and priced. ${listedShopPricesCopy()}`],
        ["Is the price inclusive?", "Prices are in INR and include applicable taxes."],
        ["Are there quantity offers?", "Until 10 January 2027, select three bottles and save ₹30, or select six and save ₹60. The better offer applies once, automatically, in the bag and at checkout."],
        ["How does REMEMBERED work?", `Ten percent off the house. ${REMEMBERED_REPEAT_MESSAGE}`],
        ["How long does the perfume last?", perfumeLongevity],
        ["Do batches smell exactly the same?", perfumeBatches],
        ["Do you read customer feedback?", "Yes. We read each of our customer feedbacks and improve our products accordingly. Each batch is better than the previous one, and different. Feedback from customers who have already purchased is more valuable than feedback from those who have not. Share a note on the Feedback page."],
        ["How do Still and Zest change on skin?", `${stillOnSkin} ${zestOnSkin}`],
      ],
    },
  ];
}

export default function FaqPage() {
  const groups = faqGroups();
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <p className="eyebrow text-muted">Questions</p>
      <h1 className="mt-3 font-serif text-6xl">FAQ</h1>
      <div className="mt-12 space-y-12">
        {groups.map((group) => (
          <section key={group.title}>
            <h2 className="font-serif text-4xl">{group.title}</h2>
            <div className="mt-4 divide-y divide-line border-y border-line">
              {group.items.map(([question, answer]) => (
                <details key={question} className="py-4">
                  <summary className="cursor-pointer text-base">{question}</summary>
                  <p className="mt-3 text-sm leading-6 text-muted">{answer}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
