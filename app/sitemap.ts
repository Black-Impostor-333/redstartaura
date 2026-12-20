import type { MetadataRoute } from "next";
import { publicCatalog } from "@/lib/server/commerce";
import { isShopVisible } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://127.0.0.1:43123";
  const { products } = await publicCatalog();
  const staticRoutes = ["", "/shop", "/story", "/faq", "/feedback", "/contact", "/track", "/privacy", "/terms", "/shipping-returns"].map((path) => ({
    url: `${site}${path || "/"}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.6,
  }));
  const fragrances = products.filter(isShopVisible).map((product) => ({
    url: `${site}/product/${product.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));
  return [...staticRoutes, ...fragrances];
}
