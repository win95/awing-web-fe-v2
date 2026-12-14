import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { resolveMarketFromHost, MARKETS } from "@/lib/i18n/config";

const STATIC_ROUTES = [
  "",
  "/products",
  "/network",
  "/network/explorer",
  "/resources",
  "/about",
  "/partners",
  "/leadership",
  "/careers",
  "/contact",
  "/newsroom",
  "/newsroom/events",
  "/faq",
  "/legal/privacy",
  "/legal/terms",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const headersList = await headers();
  const host = headersList.get("host") || "";
  const market = resolveMarketFromHost(host);
  const domain = market.primaryDomain;

  const entries: MetadataRoute.Sitemap = [];

  for (const route of STATIC_ROUTES) {
    for (const locale of market.supportedLocales) {
      const pathWithLocale = `/${locale}${route}`;
      const url = `https://${domain}${pathWithLocale}`;

      const languages: Record<string, string> = {
        "vi-VN": `https://${MARKETS.VN.primaryDomain}/vi${route}`,
        "en-VN": `https://${MARKETS.VN.primaryDomain}/en${route}`,
        en: `https://${MARKETS.GLOBAL.primaryDomain}/en${route}`,
        "id-ID": `https://${MARKETS.ID.primaryDomain}/id${route}`,
        "x-default": `https://${MARKETS.GLOBAL.primaryDomain}/en${route}`,
      };

      entries.push({
        url,
        lastModified: new Date(),
        changeFrequency: route === "" || route === "/network" ? "daily" : "weekly",
        priority: route === "" ? 1.0 : route === "/products" || route === "/network" ? 0.9 : 0.8,
        alternates: {
          languages,
        },
      });
    }
  }

  return entries;
}
