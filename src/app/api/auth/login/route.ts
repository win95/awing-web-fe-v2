import { NextResponse } from "next/server";
import { SESSION_COOKIE, keycloakEnabled } from "@/lib/auth/session";
import { TEMP_SESSION_COOKIE, createTempSession, tempLoginEnabled, verifyTempCredentials } from "@/lib/auth/temp-session";

const BACKEND_URL = (process.env.BACKEND_URL ?? "https://api.awifi.vn").replace(/\/+$/, "");
const cookieOpts = { httpOnly: true, sameSite: "lax" as const, path: "/", secure: process.env.NODE_ENV === "production" };

// Service call: BE /v1/auth/login (Keycloak direct grant, client awing-web) issues BE JWT.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
  if (!body.email || !body.password) return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
  // TEMP account wins when configured: BE 401 must not block the env demo login.
  if (tempLoginEnabled() && verifyTempCredentials(body.email, body.password)) {
    const out = NextResponse.json({ ok: true, temp: true });
    out.cookies.set(TEMP_SESSION_COOKIE, createTempSession(body.email), { ...cookieOpts, maxAge: 7 * 24 * 3600 });
    return out;
  }
  if (keycloakEnabled()) {
    try {
      const res = await fetch(`${BACKEND_URL}/v1/auth/login`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: body.email, password: body.password }),
        signal: AbortSignal.timeout(10000), cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { token?: string };
        if (data.token) {
          const out = NextResponse.json({ ok: true });
          out.cookies.set(SESSION_COOKIE, data.token, { ...cookieOpts, maxAge: 24 * 3600 });
          return out;
        }
      } else if (res.status !== 503) {
        return NextResponse.json({ error: "invalid_credentials" }, { status: res.status === 429 ? 429 : 401 });
      }
    } catch { /* fall through to TEMP fallback below */ }
  }
  // TEMP already checked above; reaching here means credentials did not match.
  if (tempLoginEnabled() && verifyTempCredentials(body.email, body.password)) {
    const out = NextResponse.json({ ok: true, temp: true });
    out.cookies.set(TEMP_SESSION_COOKIE, createTempSession(body.email), { ...cookieOpts, maxAge: 7 * 24 * 3600 });
    return out;
  }
  return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
}

// Service call: logout clears both session cookies (BE JWT denylist is best-effort).
export async function DELETE(request: Request) {
  const token = request.headers.get("cookie")?.match(/awing_session=([^;]+)/)?.[1];
  if (token) {
    await fetch(`${BACKEND_URL}/v1/auth/logout`, {
      method: "POST", headers: { authorization: `Bearer ${decodeURIComponent(token)}` },
      signal: AbortSignal.timeout(5000), cache: "no-store",
    }).catch(() => null);
  }
  const out = NextResponse.json({ ok: true });
  out.cookies.set(SESSION_COOKIE, "", { ...cookieOpts, maxAge: 0 });
  out.cookies.set(TEMP_SESSION_COOKIE, "", { ...cookieOpts, maxAge: 0 });
  return out;
}
