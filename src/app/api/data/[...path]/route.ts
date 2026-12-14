import { NextRequest, NextResponse } from "next/server";

// Thin BFF proxy to the BE data API; only allowlisted GET resources pass through.
const BACKEND_URL = (process.env.BACKEND_URL ?? "https://api.awifi.vn").replace(/\/+$/, "");
const ALLOWLIST = new Set([
  "meta",
  "snapshot",
  "timeseries",
  "provinces/top",
  "partners/top",
  "places/by-category-mien",
  "culture-points",
  "etl/status",
]);

export const dynamic = "force-dynamic";

function errorResponse(status: number, code: string, message: string) {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const resource = path.join("/");
  if (!ALLOWLIST.has(resource)) {
    return errorResponse(404, "NOT_FOUND", `Resource '${resource}' is not available.`);
  }
  const target = new URL(`${BACKEND_URL}/v1/${resource}`);
  target.search = request.nextUrl.search;
  const headers: Record<string, string> = { accept: "application/json" };
  // Forward the client IP so BE guest rate limiting buckets per visitor, not per BFF.
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) headers["x-forwarded-for"] = forwardedFor;
  try {
    const res = await fetch(target, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const body = await res.text();
    return new NextResponse(body, {
      status: res.status,
      headers: {
        "Content-Type": res.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return errorResponse(502, "BACKEND_UNAVAILABLE", "Backend data API is unavailable.");
  }
}
