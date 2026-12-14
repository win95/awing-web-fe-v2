import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { resolveMarketFromHost } from "@/lib/i18n/config";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const headersList = await headers();
  const host = headersList.get("host") || "";
  const isStaging =
    process.env.NEXT_PUBLIC_APP_ENV === "staging" ||
    host.includes("staging") ||
    host.includes("preview");

  // Staging environments must be completely noindexed
  if (isStaging) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  const market = resolveMarketFromHost(host);
  const domain = market.primaryDomain;

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/preview/", "/admin/"],
    },
    sitemap: `https://${domain}/sitemap.xml`,
  };
}
