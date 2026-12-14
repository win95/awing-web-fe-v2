/**
 * Legacy URL Redirect Mapping Table (301 Permanent Redirects)
 * Includes BOD Review 2 URL migrations (/media/news/*, /wi-fi-users/faq).
 */

export interface RedirectEntry {
  source: string;
  destination: string;
  permanent: boolean;
}

export const LEGACY_REDIRECTS: RedirectEntry[] = [
  { source: "/old-about", destination: "/about", permanent: true },
  { source: "/gioi-thieu-cong-ty", destination: "/about", permanent: true },
  { source: "/old-products", destination: "/products", permanent: true },
  { source: "/san-pham-cu", destination: "/products", permanent: true },
  { source: "/giai-phap-doanh-nghiep", destination: "/solutions", permanent: true },
  { source: "/old-solutions", destination: "/solutions", permanent: true },
  { source: "/tin-tuc-su-kien/tin-moi", destination: "/news", permanent: true },
  { source: "/tin-tuc-cu", destination: "/news", permanent: true },
  { source: "/old-blog", destination: "/news", permanent: true },
  { source: "/media/news", destination: "/newsroom", permanent: true },
  { source: "/wi-fi-users/faq", destination: "/faq", permanent: true },
  { source: "/bao-cao-phan-tich-2023", destination: "/data", permanent: true },
  { source: "/old-data-portal", destination: "/data", permanent: true },
  { source: "/lien-he-cu", destination: "/contact", permanent: true },
  { source: "/old-contact-us", destination: "/contact", permanent: true },
  { source: "/bang-gia-cu", destination: "/products", permanent: true },
  { source: "/old-pricing", destination: "/products", permanent: true },
];

/**
 * Match a pathname against exact legacy redirects or wildcard /media/news/* migrations
 */
export function matchRedirect(pathname: string): RedirectEntry | undefined {
  const normalized =
    pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
  const lower = normalized.toLowerCase();

  const exact = LEGACY_REDIRECTS.find((entry) => {
    const entrySource =
      entry.source.endsWith("/") && entry.source.length > 1
        ? entry.source.slice(0, -1)
        : entry.source;
    return entrySource.toLowerCase() === lower;
  });
  if (exact) return exact;

  if (lower.startsWith("/media/news/")) {
    const rest = normalized.slice("/media/news/".length);
    if (rest) {
      return {
        source: normalized,
        destination: `/newsroom/news/${rest}`,
        permanent: true,
      };
    }
  }

  return undefined;
}
