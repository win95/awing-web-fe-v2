// Server-only Strapi reads for Network v2 brand logos.
// Source of truth: awing-web-be-v2 partner content type (name + required
// logo media + consent_flag). The BE data API PartnerRow has no logo field,
// so logos are matched by normalized partner name; unmatched brands keep
// their name chip. Any failure returns an empty map (chips only).

const INTERNAL_URL = (process.env.STRAPI_INTERNAL_URL ?? "").replace(/\/+$/, "");
const PUBLIC_URL = (process.env.NEXT_PUBLIC_STRAPI_URL ?? "").replace(/\/+$/, "");
const REVALIDATE_SECONDS = 1800;
const TIMEOUT_MS = 8000;

export function normalizeBrandName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

interface StrapiPartner {
  name?: string;
  consent_flag?: boolean;
  logo?: { url?: string } | null;
}

// Logo assets extracted from Figma Website 2.0 Venue Brands (local fallback;
// Strapi logo wins when present).
const LOCAL_BRAND_LOGOS: Record<string, string> = {
  anvi: "/assets/network-v2/brands/an-vi.png",
  belloa: "/assets/network-v2/brands/belloa.png",
  bravino: "/assets/network-v2/brands/bravino.png",
  brewlune: "/assets/network-v2/brands/brewlune.png",
  brewvia: "/assets/network-v2/brands/brewvia.png",
  gs25: "/assets/network-v2/brands/gs25.png",
  breezi: "/assets/network-v2/brands/breezi.png",
  chamtien: "/assets/network-v2/brands/cham-tien.png",
  dailio: "/assets/network-v2/brands/dailio.png",
  dashago: "/assets/network-v2/brands/dashago.png",
  aeon: "/assets/network-v2/brands/aeon.png",
  highlandscoffee: "/assets/network-v2/brands/highlands-coffee.png",
  highlands: "/assets/network-v2/brands/highlands-coffee.png",
  katinat: "/assets/network-v2/brands/katinat.png",
  lotteria: "/assets/network-v2/brands/lotteria.png",
  ministop: "/assets/network-v2/brands/ministop.png",
  nhathuoclongchau: "/assets/network-v2/brands/nha-thuoc-long-chau.png",
  longchau: "/assets/network-v2/brands/nha-thuoc-long-chau.png",
  thegioididong: "/assets/network-v2/brands/the-gioi-di-dong.png",
  vietnamairlines: "/assets/network-v2/brands/vietnam-airlines.png",
  winmart: "/assets/network-v2/brands/winmart.png",
};

export async function getPartnerLogos(locale: string): Promise<Map<string, string>> {
  const logos = new Map<string, string>(Object.entries(LOCAL_BRAND_LOGOS));
  const base = INTERNAL_URL || PUBLIC_URL;
  if (!base) return logos;
  const params = new URLSearchParams({
    "populate[logo][fields][0]": "url",
    "fields[0]": "name",
    "fields[1]": "consent_flag",
    "filters[consent_flag][$eq]": "true",
    "pagination[pageSize]": "100",
    locale,
  });
  try {
    const res = await fetch(`${base}/api/partners?${params.toString()}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) return logos;
    const json = (await res.json()) as { data?: StrapiPartner[] };
    for (const partner of json.data ?? []) {
      if (!partner.name || partner.consent_flag === false || !partner.logo?.url) continue;
      const url = partner.logo.url.startsWith("http")
        ? partner.logo.url
        : `${PUBLIC_URL || base}${partner.logo.url}`;
      logos.set(normalizeBrandName(partner.name), url);
    }
  } catch {
    return logos;
  }
  return logos;
}

// Optional hero photos for Network v2 (Regions Stage / Venue Brands).
// No asset exists in repo or Strapi yet, so these stay unset and the
// gradient/dot-map panels render; set to a stable https or /assets URL
// once design supplies the photos. Never an expiring Figma URL.
export function networkV2HeroImages(): { regions: string | null; brands: string | null } {
  const clean = (value?: string) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  };
  return {
    regions: clean(process.env.NETWORK_V2_REGIONS_HERO_IMAGE) ?? "/assets/network-v2/regions-hero.png",
    brands: clean(process.env.NETWORK_V2_BRANDS_HERO_IMAGE) ?? "/assets/network-v2/brands-hero.jpg",
  };
}
