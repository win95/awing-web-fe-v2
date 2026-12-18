import type {
  NetworkFilter,
  PartnersTop,
  PlacesByCategoryMien,
  ProvincesTop,
  Snapshot,
  Timeseries,
} from "./shared";

// Server-only BE access for Network pages; BACKEND_URL never reaches the client.
const BACKEND_URL = (process.env.BACKEND_URL ?? "https://api.awifi.vn").replace(/\/+$/, "");
const REVALIDATE_SECONDS = 1800;
const TIMEOUT_MS = 8000;

// Any failure returns null so each section renders its own empty/error state.
async function fetchBe<T>(path: string): Promise<T | null> {
  try {
    const { getAuthState } = await import("@/lib/auth/session");
    const { token } = await getAuthState();
    const res = await fetch(`${BACKEND_URL}/v1/${path}`, {
      headers: { accept: "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      // Tier data must never enter the shared cache; guest data revalidates.
      ...(token ? { cache: "no-store" as const } : { next: { revalidate: REVALIDATE_SECONDS } }),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

// Total-filter params shared by every BE endpoint (category = venue_type alias,
// month = calendar month, tier-clamped by BE). Empty scope returns []/nulls
// from BE; callers render empty states, never national numbers.
function filterParams(filter?: Partial<NetworkFilter>): URLSearchParams {
  const params = new URLSearchParams();
  if (filter?.region) params.set("region", filter.region);
  if (filter?.province) params.set("province", filter.province);
  if (filter?.category) params.set("category", filter.category);
  if (filter?.month) params.set("month", filter.month);
  return params;
}

export async function getSnapshot(filter?: Partial<NetworkFilter>) {
  const params = filterParams(filter);
  // No month -> rolling 30-day window; month -> that calendar month.
  if (!filter?.month) params.set("days", "30");
  const data = await fetchBe<Snapshot>(`snapshot?${params.toString()}`);
  // Joint category+scope may be null until BE backfill: empty, not national.
  if (!data || typeof data.views !== "number" || typeof data.places !== "number") return null;
  return data;
}

// Province ranking for map/Top10 (category+month scoped) or the province
// picker (month only). No region/province param: the list itself is the scope.
export function getProvincesTop(filter?: Partial<Pick<NetworkFilter, "category" | "month">>) {
  const params = filterParams(filter);
  params.set("limit", "34");
  return fetchBe<ProvincesTop>(`provinces/top?${params.toString()}`);
}

// Guest window is fixed at 30 days / current month; BE tier-clamps month.
export function getPartnersTop(filter?: Partial<NetworkFilter>, limit?: number) {
  const params = filterParams(filter);
  if (!filter?.month) params.set("window_days", "30");
  if (limit) params.set("limit", String(limit));
  return fetchBe<PartnersTop>(`partners/top?${params.toString()}`);
}

export function getTimeseries(
  granularity: "day" | "week" | "month",
  filter?: Partial<NetworkFilter>,
  window?: { from: string; to: string }
) {
  const params = filterParams(filter);
  params.set("metric", "views");
  params.set("granularity", granularity);
  if (window) {
    params.set("from", window.from);
    params.set("to", window.to);
  }
  return fetchBe<Timeseries>(`timeseries?${params.toString()}`);
}

// Category distribution: province+month scoped (region sliced from byMien,
// category selection only highlights). Month-only call feeds the 3-region matrix.
export function getPlacesByCategoryMien(
  filter?: Partial<Pick<NetworkFilter, "province" | "month">>
) {
  const params = filterParams(filter);
  const qs = params.toString();
  return fetchBe<PlacesByCategoryMien>(`places/by-category-mien${qs ? `?${qs}` : ""}`);
}
