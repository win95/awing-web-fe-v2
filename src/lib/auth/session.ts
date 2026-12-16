import { cookies } from "next/headers";
import { TEMP_SESSION_COOKIE, tempLoginEnabled, parseTempSession } from "./temp-session";

// Server-side auth state: BE JWT (Keycloak via BE) first, TEMP session fallback.
export const SESSION_COOKIE = "awing_session";
export type AuthTier = "guest" | "account";

export function keycloakEnabled() {
  return (process.env.KEYCLOAK_URL ?? "https://auth.awifi.vn").trim().toLowerCase() !== "off";
}

// Decode BE JWT claims for display tier only; BE verifies signature on data calls.
function parseBeToken(value: string | undefined): { email: string; token: string } | null {
  if (!value) return null;
  try {
    const payload = JSON.parse(Buffer.from(value.split(".")[1] ?? "", "base64url").toString()) as {
      type?: string; email?: string; exp?: number;
    };
    if (payload.type !== "user" || !payload.email || !payload.exp || payload.exp * 1000 <= Date.now()) return null;
    return { email: payload.email, token: value };
  } catch { return null; }
}

// Tier resolution from httpOnly cookies; never from localStorage.
export async function getAuthState(): Promise<{
  tier: AuthTier; email: string | null; tempEnabled: boolean; keycloakEnabled: boolean; token: string | null;
}> {
  const jar = await cookies();
  const be = parseBeToken(jar.get(SESSION_COOKIE)?.value);
  if (be) return { tier: "account", email: be.email, tempEnabled: tempLoginEnabled(), keycloakEnabled: keycloakEnabled(), token: be.token };
  const email = parseTempSession(jar.get(TEMP_SESSION_COOKIE)?.value);
  return { tier: email ? "account" : "guest", email, tempEnabled: tempLoginEnabled(), keycloakEnabled: keycloakEnabled(), token: null };
}
