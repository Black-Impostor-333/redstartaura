import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Outfit } from "next/font/google";
import { Toaster } from "sonner";
import { MetaPixel } from "@/components/meta-pixel";
import { Providers } from "@/components/shop-context";
import { Shell } from "@/components/shell";
import { publicCatalog } from "@/lib/server/commerce";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://127.0.0.1:43123";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: "AURA — Scents that leave an impression",
    template: "%s · AURA",
  },
  description: "AURA is a fragrance house of 10 ml eaux de parfum. Scents that leave an impression. Be remembered.",
  openGraph: {
    title: "AURA — Scents that leave an impression",
    description: "A house of small bottles and long memory. 10 ml eaux de parfum, composed for India.",
    locale: "en_IN",
    type: "website",
    images: ["/products/aura-hero.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1424",
  width: "device-width",
  initialScale: 1,
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const catalog = await publicCatalog();
  return (
    <html lang="en" className={`${outfit.variable} ${cormorant.variable} h-full`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col antialiased">
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var r=localStorage.getItem("aura.scentPreference.v1");document.documentElement.setAttribute("data-scent-pref",r?"saved":"ask")}catch(e){document.documentElement.setAttribute("data-scent-pref","ask")}',
          }}
        />
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Providers initial={catalog}>
          <Shell>{children}</Shell>
        </Providers>
        <MetaPixel />
        <Toaster position="top-center" offset={88} />
      </body>
    </html>
  );
}
