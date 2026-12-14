/**
 * i18n Configuration & Market Mapping
 */

export const LOCALES = ["vi", "en", "id"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "vi";

export type Market = "VN" | "SG" | "ID" | "GLOBAL";

export interface MarketConfig {
  code: Market;
  name: string;
  defaultLocale: Locale;
  supportedLocales: Locale[];
  domains: string[];
  primaryDomain: string;
  currency: string;
  timeZone: string;
}

export const MARKETS: Record<Market, MarketConfig> = {
  VN: {
    code: "VN",
    name: "Vietnam",
    defaultLocale: "vi",
    supportedLocales: ["vi", "en"],
    domains: ["aw.vn", "awing.vn", "vietnam.aw.com", "localhost:3000", "127.0.0.1:3000"],
    primaryDomain: "aw.vn",
    currency: "VND",
    timeZone: "Asia/Ho_Chi_Minh",
  },
  SG: {
    code: "SG",
    name: "Singapore / SEA",
    defaultLocale: "en",
    supportedLocales: ["en"],
    domains: ["aw.sg", "sea.aw.com"],
    primaryDomain: "aw.sg",
    currency: "SGD",
    timeZone: "Asia/Singapore",
  },
  ID: {
    code: "ID",
    name: "Indonesia",
    defaultLocale: "id",
    supportedLocales: ["id", "en"],
    domains: ["aw.id", "awing.id", "indonesia.aw.com"],
    primaryDomain: "aw.id",
    currency: "IDR",
    timeZone: "Asia/Jakarta",
  },
  GLOBAL: {
    code: "GLOBAL",
    name: "Global",
    defaultLocale: "en",
    supportedLocales: ["en", "vi", "id"],
    domains: ["aw.com", "awing.global", "global.aw.com"],
    primaryDomain: "aw.com",
    currency: "USD",
    timeZone: "UTC",
  },
};

/**
 * Resolve Market based on hostname
 */
export function resolveMarketFromHost(host?: string | null): MarketConfig {
  if (!host) return MARKETS.VN;
  const cleanHost = host.split(":")[0].toLowerCase();

  for (const market of Object.values(MARKETS)) {
    if (market.domains.some((d) => d.split(":")[0].toLowerCase() === cleanHost)) {
      return market;
    }
  }

  // Fallback pattern matching
  if (cleanHost.endsWith(".vn")) return MARKETS.VN;
  if (cleanHost.endsWith(".sg")) return MARKETS.SG;
  if (cleanHost.endsWith(".id")) return MARKETS.ID;

  return MARKETS.GLOBAL;
}
