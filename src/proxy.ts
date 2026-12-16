import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveMarketFromHost, LOCALES, DEFAULT_LOCALE, type Locale } from "./lib/i18n/config";
import { matchRedirect } from "./lib/redirects/mapping";
import { generateNonce, buildSecurityHeaders } from "./lib/security/headers";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // BE OAuth callback redirects to /?auth_token=<BE JWT>; store it httpOnly, strip from URL.
  const authToken = request.nextUrl.searchParams.get("auth_token");
  if (authToken) {
    const clean = request.nextUrl.clone();
    clean.searchParams.delete("auth_token");
    const res = NextResponse.redirect(clean);
    res.cookies.set("awing_session", authToken, {
      httpOnly: true, sameSite: "lax", path: "/", maxAge: 24 * 3600,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  }

  // 1. Check legacy 301 redirects first
  const redirectTarget = matchRedirect(pathname);
  if (redirectTarget) {
    const destinationUrl = new URL(redirectTarget.destination, request.url);
    return NextResponse.redirect(destinationUrl, 301);
  }

  // 2. Identify Market based on host domain
  const host = request.headers.get("host") || request.headers.get("x-forwarded-host") || "";
  const market = resolveMarketFromHost(host);

  // 3. Extract locale from path segments
  const pathSegments = pathname.split("/").filter(Boolean);
  const firstSegment = pathSegments[0] as Locale | undefined;
  const isLocaleInPath = firstSegment && LOCALES.includes(firstSegment);

  // If root or missing locale prefix, redirect to market default locale
  if (!isLocaleInPath) {
    const targetLocale = market.defaultLocale || DEFAULT_LOCALE;
    const redirectUrl = new URL(`/${targetLocale}${pathname}`, request.url);
    // Preserve query parameters
    redirectUrl.search = request.nextUrl.search;
    return NextResponse.redirect(redirectUrl, 307);
  }

  const currentLocale = firstSegment;

  // 4. Generate security nonce & headers
  const nonce = generateNonce();
  const isDevOrStaging =
    process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_APP_ENV === "staging";
  const cspReportOnly = process.env.CSP_REPORT_ONLY === "true";
  const securityHeaders = buildSecurityHeaders({
    nonce,
    isStagingOrDev: isDevOrStaging,
    cspReportOnly,
  });

  // 5. Clone request headers & pass context down
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("x-market", market.code);
  requestHeaders.set("x-locale", currentLocale);
  requestHeaders.set("x-pathname", pathname);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  // Apply security headers to response
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - api routes (/api/*)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt
     * - static asset files (svg, png, jpg, etc.)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)",
    "/",
  ],
};
