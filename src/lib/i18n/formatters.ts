import type { Locale } from "./config";

const LOCALE_TAGS: Record<Locale, string> = {
  vi: "vi-VN",
  en: "en-US",
  id: "id-ID",
};

/**
 * Format date according to locale
 */
export function formatDate(
  date: Date | string | number,
  locale: Locale = "vi",
  options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "short",
    day: "numeric",
  }
): string {
  const d = typeof date === "object" ? date : new Date(date);
  if (isNaN(d.getTime())) return "";

  return new Intl.DateTimeFormat(LOCALE_TAGS[locale] || "vi-VN", options).format(d);
}

/**
 * Format datetime including hour and minutes
 */
export function formatDateTime(date: Date | string | number, locale: Locale = "vi"): string {
  return formatDate(date, locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Format numeric value with locale standard decimal & grouping separators
 */
export function formatNumber(
  value: number,
  locale: Locale = "vi",
  options?: Intl.NumberFormatOptions
): string {
  if (typeof value !== "number" || isNaN(value)) return "0";
  return new Intl.NumberFormat(LOCALE_TAGS[locale] || "vi-VN", options).format(value);
}

/**
 * Format financial currency
 */
export function formatCurrency(
  amount: number,
  locale: Locale = "vi",
  currency: string = locale === "vi" ? "VND" : locale === "id" ? "IDR" : "USD"
): string {
  if (typeof amount !== "number" || isNaN(amount)) return "0";

  return new Intl.NumberFormat(LOCALE_TAGS[locale] || "vi-VN", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "VND" || currency === "IDR" ? 0 : 2,
  }).format(amount);
}

/**
 * Format percentage
 */
export function formatPercent(value: number, locale: Locale = "vi", decimals: number = 1): string {
  if (typeof value !== "number" || isNaN(value)) return "0%";
  return new Intl.NumberFormat(LOCALE_TAGS[locale] || "vi-VN", {
    style: "percent",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value / 100);
}
