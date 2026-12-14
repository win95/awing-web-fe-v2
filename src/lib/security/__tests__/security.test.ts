import { describe, it, expect } from "vitest";
import { generateNonce, buildSecurityHeaders } from "../headers";
import { sanitizeCmsHtml } from "../sanitize";

describe("Security Headers & Nonce", () => {
  it("should generate random cryptographic nonces", () => {
    const nonce1 = generateNonce();
    const nonce2 = generateNonce();
    expect(nonce1).toBeDefined();
    expect(nonce2).toBeDefined();
    expect(nonce1).not.toBe(nonce2);
  });

  it("should build essential security headers (HSTS, nosniff, Referrer-Policy, frame-ancestors)", () => {
    const nonce = "test-nonce-123";
    const headers = buildSecurityHeaders({ nonce, isStagingOrDev: false, cspReportOnly: false });

    expect(headers["Strict-Transport-Security"]).toContain("max-age=63072000");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Content-Security-Policy"]).toContain(`'nonce-${nonce}'`);
    expect(headers["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
  });

  it("should switch to Content-Security-Policy-Report-Only on staging or when flag is enabled", () => {
    const headers = buildSecurityHeaders({
      nonce: "test",
      isStagingOrDev: true,
      cspReportOnly: true,
    });
    expect(headers["Content-Security-Policy-Report-Only"]).toBeDefined();
    expect(headers["Content-Security-Policy"]).toBeUndefined();
  });
});

describe("HTML Sanitization & Iframe Whitelist", () => {
  it("should strip malicious script tags, onerror, and onload handlers", () => {
    const maliciousHtml = `<div><p>Safe content</p><script>alert('xss')</script><img src="x" onerror="alert(1)" /></div>`;
    const cleaned = sanitizeCmsHtml(maliciousHtml);

    expect(cleaned).not.toContain("<script>");
    expect(cleaned).not.toContain("alert");
    expect(cleaned).not.toContain("onerror");
    expect(cleaned).toContain("<p>Safe content</p>");
  });

  it("should allow whitelisted iframe embeds (e.g. YouTube, Vimeo)", () => {
    const youtubeEmbed = `<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" width="560" height="315"></iframe>`;
    const cleaned = sanitizeCmsHtml(youtubeEmbed);
    expect(cleaned).toContain("youtube.com/embed");
  });

  it("should strip disallowed iframes from untrusted domains", () => {
    const untrustedIframe = `<iframe src="https://evil-phishing-site.com/frame"></iframe>`;
    const cleaned = sanitizeCmsHtml(untrustedIframe);
    expect(cleaned).not.toContain("evil-phishing-site.com");
  });
});
