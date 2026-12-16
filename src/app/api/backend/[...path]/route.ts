import { NextResponse } from "next/server";

const BACKEND_URL = (process.env.BACKEND_URL ?? "https://api.awifi.vn").replace(/\/+$/, "");

// Router call: BFF proxy for BE OAuth flow (/api/backend/api/auth/keycloak*).
async function proxy(request: Request, path: string[]) {
  const url = new URL(request.url);
  const target = `${BACKEND_URL}/${path.join("/")}${url.search}`;
  const res = await fetch(target, {
    method: request.method,
    headers: { cookie: request.headers.get("cookie") ?? "", accept: request.headers.get("accept") ?? "*/*" },
    redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (!res) return NextResponse.json({ error: "backend_unavailable" }, { status: 502 });
  const out = new NextResponse(res.body, { status: res.status });
  for (const name of ["location", "content-type", "set-cookie"]) {
    const value = res.headers.get(name);
    if (value) out.headers.set(name, value);
  }
  return out;
}

export async function GET(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(request, (await ctx.params).path);
}
