import { NextResponse } from "next/server";
import { createTempSession, tempLoginEnabled, verifyTempCredentials, TEMP_SESSION_COOKIE } from "@/lib/auth/temp-session";

// TEMP login endpoint; disabled (404) unless TEMP_LOGIN_EMAIL/PASSWORD are set.
export async function POST(request: Request) {
  if (!tempLoginEnabled()) return NextResponse.json({ error: "disabled" }, { status: 404 });
  const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
  if (!body.email || !body.password || !verifyTempCredentials(body.email, body.password)) {
    return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(TEMP_SESSION_COOKIE, createTempSession(body.email), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 7 * 24 * 3600,
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}

// TEMP logout clears the session cookie.
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(TEMP_SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}
