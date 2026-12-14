import { describe, it, expect } from "vitest";
import { LEGACY_REDIRECTS, matchRedirect } from "../mapping";

describe("301 Legacy URL Redirects", () => {
  it("should have all entries marked as permanent (301)", () => {
    expect(LEGACY_REDIRECTS.length).toBeGreaterThan(0);
    LEGACY_REDIRECTS.forEach((entry) => {
      expect(entry.permanent).toBe(true);
      expect(entry.source.startsWith("/")).toBe(true);
      expect(entry.destination.startsWith("/")).toBe(true);
    });
  });

  it("should match known legacy sources accurately", () => {
    const match1 = matchRedirect("/old-about");
    expect(match1).toBeDefined();
    expect(match1?.destination).toBe("/about");

    const match2 = matchRedirect("/san-pham-cu");
    expect(match2).toBeDefined();
    expect(match2?.destination).toBe("/products");

    const match3 = matchRedirect("/bao-cao-phan-tich-2023/");
    expect(match3).toBeDefined();
    expect(match3?.destination).toBe("/data");

    const matchMediaPrefix = matchRedirect("/media/news/awing-2026");
    expect(matchMediaPrefix).toBeDefined();
    expect(matchMediaPrefix?.permanent).toBe(true);
    expect(matchMediaPrefix?.destination).toBe("/newsroom/news/awing-2026");

    const matchWifiFaq = matchRedirect("/wi-fi-users/faq");
    expect(matchWifiFaq).toBeDefined();
    expect(matchWifiFaq?.permanent).toBe(true);
    expect(matchWifiFaq?.destination).toBe("/faq");
  });

  it("should return undefined for non-redirect paths", () => {
    expect(matchRedirect("/products")).toBeUndefined();
    expect(matchRedirect("/valid-new-page")).toBeUndefined();
  });
});
