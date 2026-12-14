/**
 * Structured Data (JSON-LD) Generators
 */

export function generateOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "AW Platform",
    url: "https://aw.vn",
    logo: "https://aw.vn/logo.svg",
    sameAs: [
      "https://linkedin.com/company/aw-platform",
      "https://facebook.com/awplatform.vn",
      "https://twitter.com/aw_platform",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+84-28-7300-8888",
      contactType: "customer service",
      availableLanguage: ["Vietnamese", "English"],
    },
  };
}

export function generateWebSiteJsonLd(searchUrl = "https://aw.vn/search?q={search_term_string}") {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "AW Platform",
    url: "https://aw.vn",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: searchUrl,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function generateBreadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
