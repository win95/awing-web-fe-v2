import { describe, it, expect } from "vitest";
import { buildPageMetadata } from "../metadata";
import {
  generateOrganizationJsonLd,
  generateWebSiteJsonLd,
  generateBreadcrumbJsonLd,
} from "../jsonld";

describe("SEO Framework & Metadata", () => {
  it("should generate self-canonical URL", () => {
    const meta = buildPageMetadata({
      title: "Trang Chủ",
      description: "Mô tả AW",
      path: "/products",
      locale: "vi",
      market: "VN",
    });

    expect(meta.title).toBe("Trang Chủ | AW Platform");
    expect(meta.alternates?.canonical).toBe("https://aw.vn/vi/products");
  });

  it("should generate complete cross-domain hreflangs", () => {
    const meta = buildPageMetadata({
      title: "Trang Chủ",
      description: "Mô tả",
      path: "/data",
      locale: "vi",
      market: "VN",
    });

    const langs = meta.alternates?.languages as Record<string, string>;
    expect(langs["vi-VN"]).toBe("https://aw.vn/vi/data");
    expect(langs["en-VN"]).toBe("https://aw.vn/en/data");
    expect(langs["en"]).toBe("https://aw.com/en/data");
    expect(langs["id-ID"]).toBe("https://aw.id/id/data");
    expect(langs["x-default"]).toBe("https://aw.com/en/data");
  });

  it("should generate localized hreflangs when localizedPaths is provided", () => {
    const meta = buildPageMetadata({
      title: "Sản phẩm",
      description: "Mô tả",
      path: "/products/quang-cao",
      locale: "vi",
      market: "VN",
      localizedPaths: {
        vi: "/vi/products/quang-cao",
        en: "/en/products/advertising",
        id: "/id/products/periklanan",
      },
    });

    const langs = meta.alternates?.languages as Record<string, string>;
    expect(meta.alternates?.canonical).toBe("https://aw.vn/vi/products/quang-cao");
    expect(langs["vi-VN"]).toBe("https://aw.vn/vi/products/quang-cao");
    expect(langs["en-VN"]).toBe("https://aw.vn/en/products/advertising");
    expect(langs["en"]).toBe("https://aw.com/en/products/advertising");
    expect(langs["id-ID"]).toBe("https://aw.id/id/products/periklanan");
    expect(langs["x-default"]).toBe("https://aw.com/en/products/advertising");
  });

  it("should enforce noindex on staging or when noIndex is true", () => {
    const meta = buildPageMetadata({
      title: "Secret",
      description: "Secret",
      noIndex: true,
    });

    expect(meta.robots).toEqual(
      expect.objectContaining({
        index: false,
        follow: false,
      })
    );
  });

  it("should generate valid JSON-LD schemas", () => {
    const org = generateOrganizationJsonLd();
    expect(org["@type"]).toBe("Organization");
    expect(org.name).toBe("AW Platform");

    const website = generateWebSiteJsonLd();
    expect(website["@type"]).toBe("WebSite");
    expect(website.potentialAction["@type"]).toBe("SearchAction");

    const breadcrumbs = generateBreadcrumbJsonLd([
      { name: "Home", url: "https://aw.vn" },
      { name: "Data", url: "https://aw.vn/data" },
    ]);
    expect(breadcrumbs["@type"]).toBe("BreadcrumbList");
    expect(breadcrumbs.itemListElement.length).toBe(2);
  });
});
