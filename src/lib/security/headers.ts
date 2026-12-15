export interface SecurityHeadersConfig {
  nonce: string;
  isStagingOrDev: boolean;
  cspReportOnly?: boolean;
}

/**
 * Edge-compatible cryptographic nonce generator
 */
export function generateNonce(): string {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const array = new Uint8Array(16);
    crypto.getRandomValues(array);
    // Convert to base64
    let binary = "";
    for (let i = 0; i < array.length; i++) {
      binary += String.fromCharCode(array[i]);
    }
    return btoa(binary);
  }
  return Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
}

export function buildSecurityHeaders({
  nonce,
  isStagingOrDev,
  cspReportOnly = false,
}: SecurityHeadersConfig): Record<string, string> {
  // service call: Strapi origin from env, never hardcoded
  const strapiOrigin = (() => {
    try {
      return process.env.NEXT_PUBLIC_STRAPI_URL
        ? new URL(process.env.NEXT_PUBLIC_STRAPI_URL).origin
        : "";
    } catch {
      return "";
    }
  })();
  const cspDirectives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https: ${isStagingOrDev ? "'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https: https://*.strapi.io",
    "media-src 'self' https: data:",
    `connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.strapi.io https://*.aw.vn ${strapiOrigin}`,
    "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ]
    .filter(Boolean)
    .join("; ");

  const cspHeaderName =
    isStagingOrDev || cspReportOnly
      ? "Content-Security-Policy-Report-Only"
      : "Content-Security-Policy";

  return {
    "X-DNS-Prefetch-Control": "on",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), browsing-topics=()",
    [cspHeaderName]: cspDirectives,
    "x-nonce": nonce,
  };
}
