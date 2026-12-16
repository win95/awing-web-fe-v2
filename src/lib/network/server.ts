import type {
  PartnersTop,
  PlacesByCategoryMien,
  ProvincesTop,
  RegionCode,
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

export function getSnapshot(scope?: { region?: RegionCode; province?: string }) {
  const params = new URLSearchParams({ days: "30" });
  if (scope?.region) params.set("region", scope.region);
  if (scope?.province) params.set("province", scope.province);
  return fetchBe<Snapshot>(`snapshot?${params.toString()}`);
}

export function getProvincesTop() {
  return fetchBe<ProvincesTop>("provinces/top?limit=34");
}

// Guest window is fixed at 30 days; never request 90/365 (BE does not clamp partners/top).
export function getPartnersTop(scope?: { region?: RegionCode; province?: string }) {
  const params = new URLSearchParams({ window_days: "30" });
  if (scope?.region) params.set("region", scope.region);
  if (scope?.province) params.set("province", scope.province);
  return fetchBe<PartnersTop>(`partners/top?${params.toString()}`);
}

export function getTimeseries(granularity: "day" | "week" | "month") {
  return fetchBe<Timeseries>(`timeseries?metric=views&granularity=${granularity}`);
}

export function getPlacesByCategoryMien() {
  return fetchBe<PlacesByCategoryMien>("places/by-category-mien");
}
