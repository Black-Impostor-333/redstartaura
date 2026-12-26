import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import {
  Cormorant_Garamond,
  Noto_Naskh_Arabic,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Noto_Sans_Gujarati,
  Noto_Sans_Gurmukhi,
  Noto_Sans_Kannada,
  Noto_Sans_Malayalam,
  Noto_Sans_Tamil,
  Noto_Sans_Telugu,
  Outfit,
} from "next/font/google";
import { Toaster } from "sonner";
import { LanguageProvider } from "@/components/language-provider";
import { MetaPixel } from "@/components/meta-pixel";
import { PageTranslator } from "@/components/page-translator";
import { Providers } from "@/components/shop-context";
import { Shell } from "@/components/shell";
import { LANGUAGE_COOKIE, languageMeta, parseLanguage } from "@/lib/i18n/languages";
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

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  variable: "--font-noto-devanagari",
  display: "swap",
  preload: false,
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  variable: "--font-noto-bengali",
  display: "swap",
  preload: false,
});

const notoTamil = Noto_Sans_Tamil({
  subsets: ["tamil", "latin"],
  variable: "--font-noto-tamil",
  display: "swap",
  preload: false,
});

const notoTelugu = Noto_Sans_Telugu({
  subsets: ["telugu", "latin"],
  variable: "--font-noto-telugu",
  display: "swap",
  preload: false,
});

const notoGujarati = Noto_Sans_Gujarati({
  subsets: ["gujarati", "latin"],
  variable: "--font-noto-gujarati",
  display: "swap",
  preload: false,
});

const notoKannada = Noto_Sans_Kannada({
  subsets: ["kannada", "latin"],
  variable: "--font-noto-kannada",
  display: "swap",
  preload: false,
});

const notoMalayalam = Noto_Sans_Malayalam({
  subsets: ["malayalam", "latin"],
  variable: "--font-noto-malayalam",
  display: "swap",
  preload: false,
});

const notoGurmukhi = Noto_Sans_Gurmukhi({
  subsets: ["gurmukhi", "latin"],
  variable: "--font-noto-gurmukhi",
  display: "swap",
  preload: false,
});

const notoNaskh = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
  variable: "--font-noto-naskh",
  display: "swap",
  preload: false,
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
  const lang = parseLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value);
  const meta = languageMeta(lang);
  return (
    <html
      lang={lang}
      dir={meta.dir}
      data-lang={lang}
      className={`${outfit.variable} ${cormorant.variable} ${notoDevanagari.variable} ${notoBengali.variable} ${notoTamil.variable} ${notoTelugu.variable} ${notoGujarati.variable} ${notoKannada.variable} ${notoMalayalam.variable} ${notoGurmukhi.variable} ${notoNaskh.variable} h-full`}
    >
      <body className="flex min-h-full flex-col antialiased">
        <a className="skip" href="#main">
          Skip to content
        </a>
        <LanguageProvider initial={lang}>
          <Providers initial={catalog}>
            <Shell>{children}</Shell>
          </Providers>
          <PageTranslator />
        </LanguageProvider>
        <MetaPixel />
        <Toaster position="top-center" offset={88} />
      </body>
    </html>
  );
}
