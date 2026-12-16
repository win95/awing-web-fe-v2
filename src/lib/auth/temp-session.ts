import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// TEMP login (server-side) until Keycloak session plumbing lands; replace this module then.
export const TEMP_SESSION_COOKIE = "awing_temp_session";
export type AuthTier = "guest" | "account";

function tempEmail() { return (process.env.TEMP_LOGIN_EMAIL ?? "").trim().toLowerCase(); }
function tempPassword() { return process.env.TEMP_LOGIN_PASSWORD ?? ""; }

// TEMP login is enabled only when both env credentials are configured.
export function tempLoginEnabled() { return Boolean(tempEmail() && tempPassword()); }

function secret() {
  return process.env.TEMP_LOGIN_SECRET || createHash("sha256").update(`${tempEmail()}:${tempPassword()}`).digest("hex");
}
function sign(payload: string) { return createHmac("sha256", secret()).update(payload).digest("base64url"); }
function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a); const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

// TEMP credential check against env-configured demo account.
export function verifyTempCredentials(email: string, password: string) {
  return tempLoginEnabled() && safeEqual(email.trim().toLowerCase(), tempEmail()) && safeEqual(password, tempPassword());
}

// TEMP signed session token (email + expiry), verified server-side only.
export function createTempSession(email: string) {
  const payload = Buffer.from(JSON.stringify({ email: email.trim().toLowerCase(), exp: Date.now() + 7 * 24 * 3600 * 1000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function parseTempSession(value: string | undefined): string | null {
  if (!value || !tempLoginEnabled()) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { email?: string; exp?: number };
    return data.email === tempEmail() && typeof data.exp === "number" && data.exp > Date.now() ? data.email : null;
  } catch { return null; }
}

// TEMP tier resolution from httpOnly cookie; never from localStorage.
export async function getAuthState(): Promise<{ tier: AuthTier; email: string | null; tempEnabled: boolean }> {
  const email = parseTempSession((await cookies()).get(TEMP_SESSION_COOKIE)?.value);
  return { tier: email ? "account" : "guest", email, tempEnabled: tempLoginEnabled() };
}
