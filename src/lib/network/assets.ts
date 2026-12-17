import type { RegionCode } from "./shared";

// Static Network v2 art served from public/assets/network-v2 (webp, optimized).
// Decorative only; every consumer renders these with alt="" / aria-hidden.
const BASE = "/assets/network-v2";

export const NETWORK_V2_ASSETS = {
  globe: {
    desktop: BASE + "/globe/globe-vietnam-desktop.webp",
    mobile: BASE + "/globe/globe-vietnam-mobile.webp",
  },
  regionCardBg: BASE + "/regions/region-card-bg.webp",
  video: {
    heroExplore: {
      src: BASE + "/videos/hero-kham-pha.mp4",
      poster: BASE + "/backgrounds/hero-kham-pha-poster.webp",
    },
    explorerBackground: {
      src: BASE + "/videos/explorer-background.mp4",
      poster: BASE + "/backgrounds/explorer-background-poster.webp",
    },
  },
} as const;

export const REGION_ART: Record<RegionCode, string> = {
  Bac: BASE + "/regions/mien-bac-ha-noi-khue-van-cac.webp",
  Trung: BASE + "/regions/mien-trung-da-nang-cau-rong.webp",
  Nam: BASE + "/regions/mien-nam-tp-hcm-bitexco.webp",
};

const CATEGORY_ART: { pattern: RegExp; src: string }[] = [
  { pattern: /tien ?loi|convenience/, src: BASE + "/categories/cua-hang-tien-loi.webp" },
  { pattern: /sieu ?thi|supermarket|hypermarket|\bmart\b/, src: BASE + "/categories/sieu-thi.webp" },
  { pattern: /tttm|trung tam thuong mai|shopping|mall|giai tri|entertain|cinema/, src: BASE + "/categories/tttm-giai-tri.webp" },
  { pattern: /y ?te|health|medical|pharmac|hospital|clinic|nha thuoc/, src: BASE + "/categories/y-te.webp" },
  { pattern: /ca ?phe|coffee|cafe|nha ?hang|restaurant|f&b|fnb|food|beverage|an uong/, src: BASE + "/categories/ca-phe-nha-hang.webp" },
  { pattern: /giao ?thong|transport|transit|airport|san ?bay|ben ?xe|metro|\bbus\b/, src: BASE + "/categories/giao-thong.webp" },
];

// Maps a business-category label (vi/en, any casing/diacritics) to its card photo.
// Unknown categories return null so the card keeps its plain look.
export function categoryImage(category: string | null | undefined): string | null {
  if (!category) return null;
  const key = category
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();
  return CATEGORY_ART.find((entry) => entry.pattern.test(key))?.src ?? null;
}
