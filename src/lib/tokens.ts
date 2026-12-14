/**
 * AWING Design System 1.3 — Tokens & Product Theme Registry
 */

import type { PlatformIconKey } from "./brand-assets";

export type AwingProductId =
  "location" | "retail" | "measurement" | "insight" | "network" | "adsmanager";

export type LegacyProductId = "prod-1" | "prod-2" | "prod-3" | "prod-4" | "prod-5" | "prod-6";

export type ProductId = AwingProductId | LegacyProductId;

export interface AwingProductConfig {
  id: AwingProductId;
  legacyId: LegacyProductId;
  number: string;
  slug: string;
  slugVi: string;
  name: string;
  nameVi: string;
  shortName: string;
  tagline: string;
  taglineVi: string;
  goalLabel: string;
  goalLabelVi: string;
  category: string;
  primary: string;
  dark: string;
  subtle: string;
  text: string;
  onProduct: string;
  combo: string;
  platformIcon: PlatformIconKey;
  isMarketerCore: boolean;
}

export const AWING_PRODUCTS: Record<AwingProductId, AwingProductConfig> = {
  location: {
    id: "location",
    legacyId: "prod-1",
    number: "01",
    slug: "location-based-channel",
    slugVi: "quang-cao-theo-dia-diem",
    name: "Location-Based Channel",
    nameVi: "Location-Based Channel",
    shortName: "Location-Based",
    tagline: "Right Place, Right Time",
    taglineVi: "Đúng địa điểm, đúng thời điểm",
    goalLabel: "Reach & Awareness",
    goalLabelVi: "Độ phủ & Nhận diện",
    category: "Location-Based Advertising",
    primary: "#E31E24",
    dark: "#b30a15",
    subtle: "#ffefed",
    text: "#b30a15",
    onProduct: "#ffffff",
    combo: "#0F57EE",
    platformIcon: "lba",
    isMarketerCore: true,
  },
  retail: {
    id: "retail",
    legacyId: "prod-2",
    number: "02",
    slug: "retail-media-and-activation",
    slugVi: "retail-media-va-kich-hoat-ban-le",
    name: "Retail Media & Activation",
    nameVi: "Retail Media & Activation",
    shortName: "Retail Media",
    tagline: "Drive in-store trial & commerce action",
    taglineVi: "Thúc đẩy dùng thử & chuyển đổi tại điểm bán",
    goalLabel: "Activation & Conversion",
    goalLabelVi: "Kích hoạt & Chuyển đổi",
    category: "Retail Media & Activation",
    primary: "#F36C02",
    dark: "#953f01",
    subtle: "#fff0e9",
    text: "#953f01",
    onProduct: "#111318",
    combo: "#0F57EE",
    platformIcon: "retail",
    isMarketerCore: true,
  },
  measurement: {
    id: "measurement",
    legacyId: "prod-3",
    number: "03",
    slug: "measurement",
    slugVi: "do-luong-hieu-qua",
    name: "Measurement",
    nameVi: "Measurement",
    shortName: "Measurement",
    tagline: "Verified real-world attribution & lift",
    taglineVi: "Đo lường tác động thực & chuyển đổi được xác thực",
    goalLabel: "Proof of Impact",
    goalLabelVi: "Chứng minh hiệu quả",
    category: "Real-world Measurement",
    primary: "#F5C400",
    dark: "#6d5604",
    subtle: "#fbf3dd",
    text: "#6d5604",
    onProduct: "#111318",
    combo: "#703FBC",
    platformIcon: "measurement",
    isMarketerCore: true,
  },
  insight: {
    id: "insight",
    legacyId: "prod-4",
    number: "04",
    slug: "insights",
    slugVi: "phan-tich-thi-truong",
    name: "Insights",
    nameVi: "Insights",
    shortName: "Insights",
    tagline: "Consumer & venue behavioral intelligence",
    taglineVi: "Thấu hiểu hành vi người tiêu dùng tại điểm đến thực",
    goalLabel: "Audience Intelligence",
    goalLabelVi: "Thấu hiểu khách hàng",
    category: "Consumer & Market Insights",
    primary: "#10AD5E",
    dark: "#036735",
    subtle: "#e5faea",
    text: "#036735",
    onProduct: "#111318",
    combo: "#E5408A",
    platformIcon: "insights",
    isMarketerCore: true,
  },
  network: {
    id: "network",
    legacyId: "prod-5",
    number: "05",
    slug: "awing-network",
    slugVi: "awing-network",
    name: "AWING Network",
    nameVi: "AWING Network",
    shortName: "AWING Network",
    tagline: "Physical Wi-Fi infrastructure & venue partner portal",
    taglineVi: "Hạ tầng Wi-Fi hợp tác điểm bán trên toàn quốc",
    goalLabel: "Venue Infrastructure",
    goalLabelVi: "Hạ tầng đối tác",
    category: "Physical Infrastructure & Partner",
    primary: "#0F57EE",
    dark: "#0249da",
    subtle: "#eef4ff",
    text: "#0249da",
    onProduct: "#ffffff",
    combo: "#F36C02",
    platformIcon: "network",
    isMarketerCore: false,
  },
  adsmanager: {
    id: "adsmanager",
    legacyId: "prod-6",
    number: "06",
    slug: "ads-manager",
    slugVi: "ads-manager",
    name: "Ads Manager",
    nameVi: "Ads Manager",
    shortName: "Ads Manager",
    tagline: "Self-serve campaign buying & optimization workspace",
    taglineVi: "Nền tảng tự triển khai và tối ưu chiến dịch",
    goalLabel: "Campaign Platform",
    goalLabelVi: "Quản trị chiến dịch",
    category: "Self-serve Campaign Platform",
    primary: "#703FBC",
    dark: "#6d3cb9",
    subtle: "#f4f1ff",
    text: "#6d3cb9",
    onProduct: "#ffffff",
    combo: "#F5C400",
    platformIcon: "ads",
    isMarketerCore: false,
  },
};

export const CORE_MARKETER_PRODUCTS: AwingProductConfig[] = [
  AWING_PRODUCTS.location,
  AWING_PRODUCTS.retail,
  AWING_PRODUCTS.measurement,
  AWING_PRODUCTS.insight,
];

const LEGACY_MAP: Record<LegacyProductId, AwingProductId> = {
  "prod-1": "location",
  "prod-2": "retail",
  "prod-3": "measurement",
  "prod-4": "insight",
  "prod-5": "network",
  "prod-6": "adsmanager",
};

export function normalizeProductId(id?: string | null): AwingProductId {
  if (!id) return "location";
  if (id in AWING_PRODUCTS) return id as AwingProductId;
  if (id in LEGACY_MAP) return LEGACY_MAP[id as LegacyProductId];
  return "location";
}

export function getProductConfig(id?: string | null): AwingProductConfig {
  return AWING_PRODUCTS[normalizeProductId(id)];
}

export function getProductBySlug(slug: string): AwingProductConfig | undefined {
  return Object.values(AWING_PRODUCTS).find((p) => p.slug === slug || p.slugVi === slug);
}

/**
 * Backward-compatible theme lookup for LegacyProductId & AwingProductId
 */
export interface ProductThemeConfig {
  id: ProductId;
  awningId: AwingProductId;
  name: string;
  category: string;
  primary: string;
  dark: string;
  light: string;
  comboGradient: string;
  badgeBg: string;
  badgeText: string;
  borderHover: string;
}

function toLegacyTheme(id: ProductId, cfg: AwingProductConfig): ProductThemeConfig {
  return {
    id,
    awningId: cfg.id,
    name: cfg.name,
    category: cfg.category,
    primary: cfg.primary,
    dark: cfg.dark,
    light: cfg.subtle,
    comboGradient: "from-[#c13732] to-[#891e16]",
    badgeBg: "border-neutral-200 bg-neutral-50 text-neutral-900",
    badgeText: "text-[#c13732]",
    borderHover: "hover:border-[#8c8c8c]",
  };
}

export const PRODUCT_THEMES: Record<ProductId, ProductThemeConfig> = {
  location: toLegacyTheme("location", AWING_PRODUCTS.location),
  retail: toLegacyTheme("retail", AWING_PRODUCTS.retail),
  measurement: toLegacyTheme("measurement", AWING_PRODUCTS.measurement),
  insight: toLegacyTheme("insight", AWING_PRODUCTS.insight),
  network: toLegacyTheme("network", AWING_PRODUCTS.network),
  adsmanager: toLegacyTheme("adsmanager", AWING_PRODUCTS.adsmanager),
  "prod-1": toLegacyTheme("prod-1", AWING_PRODUCTS.location),
  "prod-2": toLegacyTheme("prod-2", AWING_PRODUCTS.retail),
  "prod-3": toLegacyTheme("prod-3", AWING_PRODUCTS.measurement),
  "prod-4": toLegacyTheme("prod-4", AWING_PRODUCTS.insight),
  "prod-5": toLegacyTheme("prod-5", AWING_PRODUCTS.network),
  "prod-6": toLegacyTheme("prod-6", AWING_PRODUCTS.adsmanager),
};

export const BREAKPOINTS = {
  xs: 360,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1200,
  "2xl": 1440,
} as const;

export const SPACING_BASE = 8;
