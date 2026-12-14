import { describe, it, expect } from "vitest";
import { resolveMarketFromHost } from "../config";
import { formatDate, formatNumber, formatCurrency, formatPercent } from "../formatters";

describe("i18n & Multi-Domain Market Mapping", () => {
  it("should correctly resolve VN market from domains", () => {
    expect(resolveMarketFromHost("aw.vn").code).toBe("VN");
    expect(resolveMarketFromHost("vietnam.aw.com").code).toBe("VN");
    expect(resolveMarketFromHost("subdomain.company.vn").code).toBe("VN");
  });

  it("should correctly resolve SG and ID markets", () => {
    expect(resolveMarketFromHost("aw.sg").code).toBe("SG");
    expect(resolveMarketFromHost("aw.id").code).toBe("ID");
  });

  it("should fallback to GLOBAL market for .com domains", () => {
    expect(resolveMarketFromHost("aw.com").code).toBe("GLOBAL");
    expect(resolveMarketFromHost("global.aw.com").code).toBe("GLOBAL");
  });

  it("should format dates accurately according to locale", () => {
    const date = new Date("2026-11-28T09:00:00Z");
    const formattedVi = formatDate(date, "vi");
    expect(formattedVi).toBeDefined();
    expect(formattedVi).toContain("2026");

    const formattedEn = formatDate(date, "en");
    expect(formattedEn).toBeDefined();
    expect(formattedEn).toContain("2026");
  });

  it("should format numbers and currencies according to locale", () => {
    const num = 1250000;
    const formattedNum = formatNumber(num, "vi");
    expect(formattedNum).toBeDefined();

    const formattedVnd = formatCurrency(num, "vi", "VND");
    expect(formattedVnd).toContain("₫");

    const formattedUsd = formatCurrency(500, "en", "USD");
    expect(formattedUsd).toContain("$");

    const formattedPct = formatPercent(14.5, "vi", 1);
    expect(formattedPct).toContain("%");
  });
});
