import { NextRequest, NextResponse } from "next/server";

// BFF proxy for the lead unlock flow; only create/verify/resend pass through.
const BACKEND_URL = (process.env.BACKEND_URL ?? "https://api.awifi.vn").replace(/\/+$/, "");

export const dynamic = "force-dynamic";

function errorResponse(status: number, code: string, message: string) {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path?: string[] }> }
) {
  const { path = [] } = await params;
  const isCreate = path.length === 0;
  const isOtpAction =
    path.length === 2 && /^\d+$/.test(path[0]) && (path[1] === "verify" || path[1] === "resend");
  if (!isCreate && !isOtpAction) {
    return errorResponse(404, "NOT_FOUND", "Lead resource is not available.");
  }
  const target = `${BACKEND_URL}/api/leads${isCreate ? "" : `/${path.join("/")}`}`;
  const headers: Record<string, string> = {
    accept: "application/json",
    "content-type": "application/json",
  };
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) headers["x-forwarded-for"] = forwardedFor;
  const body = await request.text();
  try {
    const res = await fetch(target, {
      method: "POST",
      headers,
      body: body || undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    return new NextResponse(await res.text(), {
      status: res.status,
      headers: {
        "Content-Type": res.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return errorResponse(502, "BACKEND_UNAVAILABLE", "Backend lead API is unavailable.");
  }
}
