import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/formatters";

// Shared types + pure helpers for the Network pages (server-rendered, no client state).

export type RegionCode = "Bac" | "Trung" | "Nam";
export const REGION_CODES: RegionCode[] = ["Bac", "Trung", "Nam"];
export const REGION_MIEN: Record<RegionCode, string> = {
  Bac: "Miền Bắc",
  Trung: "Miền Trung",
  Nam: "Miền Nam",
};

export interface AsOf {
  date: string;
  updated_at: string;
  status: string;
}

export interface Snapshot {
  asOf: AsOf;
  window_days: number;
  from: string;
  to: string;
  places: number;
  places_prev: number | null;
  partners: number | null;
  partners_prev: number | null;
  provinces_covered: number;
  provinces_total: number;
  growth_pct: number | null;
  per_day: number;
  per_minute: number;
  views: number;
}

export interface ProvinceRow {
  rank: number;
  province_code: string;
  province_name: string;
  region_name: string | null;
  mien: string;
  views: number;
  places: number;
  partners: number;
  top_categories: string[] | null;
}

export interface ProvincesTop {
  asOf: AsOf;
  from: string;
  to: string;
  provinces: ProvinceRow[];
}

export interface PartnerRow {
  rank: number;
  workspace_id: number;
  workspace_name: string;
  workspace_class: string | null;
  business_category: string | null;
  views: number;
  places: number;
}

export interface PartnersTop {
  asOf: AsOf;
  window_days: number;
  as_of: string;
  partners: PartnerRow[];
  // BE totals beyond the top list (optional until BE ships them).
  total?: number | null;
  total_in_category?: number | null;
}

export interface TimeseriesPoint {
  period: string;
  value: number;
  prev_value: number | null;
  diff_pct: number | null;
}

export interface Timeseries {
  asOf: AsOf;
  metric: string;
  granularity: string;
  from: string;
  to: string;
  points: TimeseriesPoint[];
}

export interface CategoryMienRow {
  business_category: string | null;
  mien: string | null;
  places: number;
}

export interface PlacesByCategoryMien {
  asOf: AsOf;
  date: string;
  rows: CategoryMienRow[];
}

export function parseRegion(value: string | string[] | undefined): RegionCode | null {
  return value === "Bac" || value === "Trung" || value === "Nam" ? value : null;
}

export function parseProvinceCode(value: string | string[] | undefined): string | null {
  return typeof value === "string" && /^\d{6}$/.test(value) ? value : null;
}

// Category deep-link param; validated against known categories by the caller.
export function parseCategory(value: string | string[] | undefined): string | null {
  return typeof value === "string" && value.length > 0 && value.length <= 120 ? value : null;
}

export function parsePartnerId(value: string | string[] | undefined): number | null {
  if (typeof value !== "string" || !/^\d{1,12}$/.test(value)) return null;
  const id = Number(value);
  return id > 0 ? id : null;
}

// Trend pin param: month "2026-12" or a date "2026-12-17" (BE period shapes).
export function parsePeriod(value: string | string[] | undefined): string | null {
  return typeof value === "string" && /^\d{4}-\d{2}(-\d{2})?$/.test(value) ? value : null;
}

// Calendar-month filter "2026-12"; BE tier-clamps it (guest = current month).
export function parseMonth(value: string | string[] | undefined): string | null {
  if (typeof value !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return null;
  return value;
}

// Total filter shared by Overview + Explorer: every section follows it.
// Province wins over region (a province already implies its region).
export interface NetworkFilter {
  region: RegionCode | null;
  province: string | null;
  category: string | null;
  month: string | null;
}

export const EMPTY_FILTER: NetworkFilter = {
  region: null,
  province: null,
  category: null,
  month: null,
};

export function parseNetworkFilter(
  query: Record<string, string | string[] | undefined>,
  options?: { legacyBrand?: boolean }
): NetworkFilter {
  const province = parseProvinceCode(query.province);
  return {
    // Province wins: drop region whenever a province is set.
    region: province ? null : parseRegion(query.region),
    province,
    // Overview renamed brand -> category; brand stays a legacy alias.
    category:
      parseCategory(query.category) ??
      (options?.legacyBrand ? parseCategory(query.brand) : null),
    month: parseMonth(query.month),
  };
}

// Patch semantics for filter links: picking a province clears the region,
// picking a region clears the province (explicit patch wins either way).
export function applyFilterPatch(
  filter: NetworkFilter,
  patch: Partial<NetworkFilter>
): NetworkFilter {
  const next = { ...filter, ...patch };
  if (patch.province) next.region = null;
  else if (patch.region) next.province = null;
  if (next.province) next.region = null;
  return next;
}

export function networkFilterParams(filter: NetworkFilter): URLSearchParams {
  const params = new URLSearchParams();
  if (filter.region) params.set("region", filter.region);
  if (filter.province) params.set("province", filter.province);
  if (filter.category) params.set("category", filter.category);
  if (filter.month) params.set("month", filter.month);
  return params;
}

// Cross-page / in-page filter link preserving the full filter.
export function filterHref(
  path: string,
  filter: NetworkFilter,
  patch?: Partial<NetworkFilter>,
  extra?: Record<string, string | null | undefined>,
  hash?: string
): string {
  const params = networkFilterParams(patch ? applyFilterPatch(filter, patch) : filter);
  for (const [key, value] of Object.entries(extra ?? {})) {
    if (value) params.set(key, value);
  }
  const qs = params.toString();
  return `${path}${qs ? `?${qs}` : ""}${hash ?? ""}`;
}

// Lead source with click context, e.g.
// "network-v2-partner|id:123|name:Winmart|category:Supermarket/Mart" so sales
// sees the exact scope the visitor was looking at. Values are flattened.
export function leadSource(base: string, context: Record<string, string | number | null | undefined>): string {
  const parts = [base];
  for (const [key, value] of Object.entries(context)) {
    if (value == null || value === "") continue;
    parts.push(`${key}:${String(value).replace(/[|\n\r]+/g, " ").trim()}`);
  }
  return parts.join("|").slice(0, 220);
}

// Compact number per locale, e.g. vi 36,3 Tr / en 36.3M.
export function formatCompact(value: number, locale: Locale): string {
  if (!Number.isFinite(value)) return "0";
  return formatNumber(value, locale, { notation: "compact", maximumFractionDigits: 1 });
}

export function formatInt(value: number, locale: Locale): string {
  return formatNumber(Math.round(value), locale, { maximumFractionDigits: 0 });
}

// Signed percent with one decimal, e.g. +50,5%.
export function formatSignedPct(value: number, locale: Locale): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  const abs = formatNumber(Math.abs(value), locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return `${sign}${abs}%`;
}

export function formatPct(value: number, locale: Locale, digits = 1): string {
  return `${formatNumber(value, locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

// BE dates are YYYY-MM-DD; parse as UTC noon so locale formatting never shifts a day.
export function formatBeDate(iso: string, locale: Locale): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  const tag = locale === "vi" ? "vi-VN" : locale === "id" ? "id-ID" : "en-GB";
  return new Intl.DateTimeFormat(tag, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export function formatBeDateShort(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return match ? `${match[3]}/${match[2]}` : iso;
}

// Province display name: vi keeps the BE name, other locales drop the Tỉnh/Thành phố prefix.
export function provinceLabel(name: string, locale: Locale): string {
  if (locale === "vi") return name;
  return name.replace(/^(Thành phố|Tỉnh)\s+/u, "");
}

export function provinceShortName(name: string): string {
  return name.replace(/^(Thành phố|Tỉnh)\s+/u, "");
}

// Sequential red scale (tokens.css --chart-seq-*) bucketed on a log scale for skewed reach.
export const SEQ_COLORS = [
  "#fce6df",
  "#f6c4b6",
  "#e07659",
  "#cd5440",
  "#c13732",
  "#a12721",
  "#891e16",
];

export const SEQ_COLORS_V2 = ["#f4e7e6", "#e7bbb9", "#da8f8c", "#ce635f", "#c13732"];

export function seqColorV2(value: number, max: number): string {
  if (value <= 0 || max <= 0) return SEQ_COLORS_V2[0];
  const ratio = Math.log10(value + 1) / Math.log10(max + 1);
  const idx = Math.min(SEQ_COLORS_V2.length - 1, Math.max(0, Math.floor(ratio * SEQ_COLORS_V2.length)));
  return SEQ_COLORS_V2[idx];
}

export function seqTextColorV2(value: number, max: number): string {
  const color = seqColorV2(value, max);
  return color === SEQ_COLORS_V2[0] || color === SEQ_COLORS_V2[1] ? "#891e16" : "#ffffff";
}

export function seqColor(value: number, max: number): string {
  if (value <= 0 || max <= 0) return SEQ_COLORS[0];
  const ratio = Math.log10(value + 1) / Math.log10(max + 1);
  const idx = Math.min(SEQ_COLORS.length - 1, Math.max(0, Math.floor(ratio * SEQ_COLORS.length)));
  return SEQ_COLORS[idx];
}

export function seqTextColor(value: number, max: number): string {
  const color = seqColor(value, max);
  return color === SEQ_COLORS[0] || color === SEQ_COLORS[1] || color === SEQ_COLORS[2]
    ? "#891e16"
    : "var(--surface)";
}

export interface RegionAggregate {
  code: RegionCode;
  views: number;
  places: number;
  partners: number;
  provinces: number;
  sharePct: number;
}

// Region totals grouped from the 34-province list (same source as the tile map).
export function aggregateRegions(provinces: ProvinceRow[]): RegionAggregate[] {
  const totalViews = provinces.reduce((sum, p) => sum + p.views, 0);
  return REGION_CODES.map((code) => {
    const rows = provinces.filter((p) => p.mien === REGION_MIEN[code]);
    const views = rows.reduce((sum, p) => sum + p.views, 0);
    return {
      code,
      views,
      places: rows.reduce((sum, p) => sum + p.places, 0),
      partners: rows.reduce((sum, p) => sum + p.partners, 0),
      provinces: rows.length,
      sharePct: totalViews > 0 ? (views / totalViews) * 100 : 0,
    };
  });
}

export interface CategoryTotal {
  category: string;
  places: number;
  byMien: Record<RegionCode, number>;
}

// Category totals from places/by-category-mien; null-category rows stay out of the ranking.
export function aggregateCategories(rows: CategoryMienRow[]): {
  categories: CategoryTotal[];
  classifiedTotal: number;
  unclassified: number;
} {
  const map = new Map<string, CategoryTotal>();
  let unclassified = 0;
  for (const row of rows) {
    if (!row.business_category) {
      if (row.mien) unclassified += row.places;
      continue;
    }
    if (!row.mien) continue;
    const entry =
      map.get(row.business_category) ??
      ({ category: row.business_category, places: 0, byMien: { Bac: 0, Trung: 0, Nam: 0 } } as CategoryTotal);
    entry.places += row.places;
    const code = REGION_CODES.find((c) => REGION_MIEN[c] === row.mien);
    if (code) entry.byMien[code] += row.places;
    map.set(row.business_category, entry);
  }
  const categories = [...map.values()].sort((a, b) => b.places - a.places);
  return {
    categories,
    classifiedTotal: categories.reduce((sum, c) => sum + c.places, 0),
    unclassified,
  };
}

// Weekend vs weekday lift from daily points with value > 0; null when not computable.
export function weekendLiftPct(points: TimeseriesPoint[]): number | null {
  const weekend: number[] = [];
  const weekday: number[] = [];
  for (const point of points) {
    if (point.value <= 0) continue;
    const day = new Date(`${point.period.slice(0, 10)}T12:00:00Z`).getUTCDay();
    if (Number.isNaN(day)) continue;
    (day === 0 || day === 6 ? weekend : weekday).push(point.value);
  }
  if (weekend.length < 2 || weekday.length < 2) return null;
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const base = avg(weekday);
  if (base <= 0) return null;
  return ((avg(weekend) - base) / base) * 100;
}

// Explorer large timeframe (months); guest locked to 3, account 3/6/12.
export type TimeframeMonths = 3 | 6 | 12;
export function parseTimeframe(value: string | string[] | undefined, isAccount: boolean): TimeframeMonths {
  if (!isAccount) return 3;
  return value === "6" ? 6 : value === "12" ? 12 : 3;
}
// Calendar window [from,to] covering the last N months incl. current month.
export function timeframeWindow(months: TimeframeMonths, now = new Date()): { from: string; to: string } {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
}

// Figma Website 2.0 location groups (pill order) -> raw ACM categories.
// BE accepts the group code as ?category= and expands it server-side.
export const CATEGORY_GROUPS = [
  { code: "cafe-restaurant", categories: ["Coffee - Beverage Chains", "Restaurant", "Coffee - Beverage Chains, Restaurant"] },
  { code: "supermarket", categories: ["Supermarket/Mart"] },
  { code: "convenience", categories: ["Convenience Store"] },
  { code: "mall-entertainment", categories: ["Mall", "Cinema", "Entertainment Venue", "Event Venues"] },
  { code: "healthcare", categories: ["Hospital"] },
  { code: "transport", categories: ["Public Transportation", "Airport", "Service Area"] },
] as const;

export function categoryGroupOf(value: string | null | undefined): string | null {
  if (!value) return null;
  const group = CATEGORY_GROUPS.find(
    (g) => g.code === value || (g.categories as readonly string[]).includes(value),
  );
  return group?.code ?? null;
}
