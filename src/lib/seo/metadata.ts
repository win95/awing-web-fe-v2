import type { Metadata } from "next";
import { MARKETS, type Locale, type Market } from "../i18n/config";

export interface PageMetadataInput {
  title: string;
  description: string;
  path?: string;
  locale?: Locale;
  market?: Market;
  ogImage?: string;
  noIndex?: boolean;
  /**
   * Optional per-locale full paths (including locale prefix & localized slug),
   * e.g. { vi: "/vi/products/quang-cao", en: "/en/products/advertising" }
   */
  localizedPaths?: Partial<Record<Locale, string>>;
}

const DEFAULT_OG_IMAGE = "https://aw.vn/og-default.png";

/**
 * Build Comprehensive SEO Metadata with Self-Canonical and Cross-Domain hreflangs
 */
export function buildPageMetadata({
  title,
  description,
  path = "",
  locale = "vi",
  market = "VN",
  ogImage = DEFAULT_OG_IMAGE,
  noIndex = false,
  localizedPaths,
}: PageMetadataInput): Metadata {
  const currentMarket = MARKETS[market] || MARKETS.VN;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const isStaging =
    process.env.NEXT_PUBLIC_APP_ENV === "staging" || process.env.NODE_ENV !== "production";

  const cleanPath = normalizedPath === "/" ? "" : normalizedPath;

  const getLocalePath = (targetLocale: Locale): string => {
    const mapped = localizedPaths?.[targetLocale];
    if (mapped) {
      return mapped.startsWith("/") ? mapped : `/${mapped}`;
    }
    return `/${targetLocale}${cleanPath}`;
  };

  // Self canonical pointing to exact current canonical page
  const canonicalUrl = `https://${currentMarket.primaryDomain}${getLocalePath(locale)}`;

  // Cross-domain hreflang mapping (vi-VN, en-VN, en, id-ID, x-default)
  const alternatesLanguages: Record<string, string> = {
    "vi-VN": `https://${MARKETS.VN.primaryDomain}${getLocalePath("vi")}`,
    "en-VN": `https://${MARKETS.VN.primaryDomain}${getLocalePath("en")}`,
    en: `https://${MARKETS.GLOBAL.primaryDomain}${getLocalePath("en")}`,
    "id-ID": `https://${MARKETS.ID.primaryDomain}${getLocalePath("id")}`,
    "x-default": `https://${MARKETS.GLOBAL.primaryDomain}${getLocalePath("en")}`,
  };

  const shouldBlockIndexing = noIndex || isStaging;

  return {
    title: `${title} | AW Platform`,
    description,
    metadataBase: new URL(`https://${currentMarket.primaryDomain}`),
    alternates: {
      canonical: canonicalUrl,
      languages: alternatesLanguages,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "AW Platform",
      locale: locale === "vi" ? "vi_VN" : locale === "id" ? "id_ID" : "en_US",
      type: "website",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
    robots: shouldBlockIndexing
      ? {
          index: false,
          follow: false,
          nocache: true,
          googleBot: { index: false, follow: false },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        },
  };
}
