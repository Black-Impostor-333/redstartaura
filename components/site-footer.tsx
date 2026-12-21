import Link from "next/link";
import { Mark } from "@/components/logo";

const columns = [
  {
    title: "House",
    links: [
      ["Shop", "/shop"],
      ["Our Story", "/story"],
      ["FAQ", "/faq"],
      ["Feedback", "/feedback"],
      ["Contact", "/contact"],
    ],
  },
  {
    title: "Care",
    links: [
      ["Track an order", "/track"],
      ["Account", "/account"],
      ["Shipping & returns", "/shipping-returns"],
    ],
  },
  {
    title: "Notes",
    links: [
      ["Privacy", "/privacy"],
      ["Terms", "/terms"],
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-paper">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Mark className="h-10 w-10 text-navy" />
          <p className="mt-4 max-w-xs font-serif text-3xl leading-none">Be remembered.</p>
          <p className="mt-4 max-w-xs text-sm leading-6 text-muted">10 ml eaux de parfum. One house. Ships across India.</p>
          <p className="mt-3 max-w-xs text-xs leading-5 text-muted">Prepaid with Razorpay. Dispatched through Delhivery, with a tracking ID when the waybill is assigned.</p>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <p className="eyebrow text-muted">{column.title}</p>
            <ul className="mt-4 space-y-2">
              {column.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-sm hover:text-navy">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 py-5 text-xs text-muted sm:px-6">
          <span>© {new Date().getFullYear()} AURA. India.</span>
          <span>Prices in INR.</span>
        </p>
      </div>
    </footer>
  );
}
