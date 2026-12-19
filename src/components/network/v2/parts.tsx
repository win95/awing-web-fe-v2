import React from "react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Locale } from "@/lib/i18n/config";
import { formatCompact, provinceLabel, REGION_MIEN, type ProvinceRow, type RegionCode } from "@/lib/network/shared";
import { PROVINCE_CELLS } from "@/lib/network/province-cells";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { AnimatedSegments, SlideIndicator } from "./motion";

// Website 2.0 visual language: light, red accent word in headings, black pills.
export function V2Tabs({
  locale,
  active,
  overviewLabel,
  explorerLabel,
  query,
}: {
  locale: string;
  active: "overview" | "explorer";
  overviewLabel: string;
  explorerLabel: string;
  // Total-filter query string preserved across Overview <-> Explorer.
  query?: string;
}) {
  const qs = query ? `?${query}` : "";
  const tab = (isActive: boolean) =>
    cn(
      "aw-v2-tab inline-flex h-14 items-center border-b-2 px-1 text-[15px] whitespace-nowrap no-underline transition-colors duration-300",
      isActive
        ? "border-[var(--accent)] font-bold text-[var(--accent)]"
        : "border-transparent text-[var(--v2-muted)] hover:text-[var(--v2-ink)]"
    );
  return (
    <nav aria-label="Network" className="sticky top-14 z-40 border-b border-[var(--v2-border)] bg-[var(--surface)]/95 backdrop-blur xl:top-[72px]">
      <div className="aw-container">
        <SlideIndicator variant="tab" className="flex gap-8 overflow-x-auto">
          <Link href={`/${locale}/network${qs}`} aria-current={active === "overview" ? "true" : undefined} className={tab(active === "overview")}>
            {overviewLabel}
          </Link>
          <Link href={`/${locale}/network/explorer${qs}`} aria-current={active === "explorer" ? "true" : undefined} className={tab(active === "explorer")}>
            {explorerLabel}
          </Link>
        </SlideIndicator>
      </div>
    </nav>
  );
}

export function V2Title({ a, b }: { a: string; b: string }) {
  return (
    <h2 className="m-0 text-[34px] leading-[1.15] font-medium tracking-tight md:text-[48px]">
      {a} <span className="text-[var(--accent)]">{b}</span>
    </h2>
  );
}

export function V2Pill({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "aw-v2-pill relative inline-flex h-11 shrink-0 items-center justify-center rounded-full border px-5 text-sm whitespace-nowrap no-underline transition-colors duration-300",
        active
          ? "border-[var(--v2-ink)] bg-[var(--v2-ink)] font-medium text-white"
          : "border-[var(--v2-control-border)] bg-[var(--surface)] text-[var(--v2-ink)] hover:border-[var(--v2-ink)]"
      )}
    >
      {children}
    </Link>
  );
}

export function V2Empty({ title, description }: { title: string; description: string }) {
  return <EmptyState title={title} description={description} className="py-10" />;
}

// Design map scale: most provinces pale, only top reach saturates red.
function mapColor(views: number, max: number): string {
  if (views <= 0 || max <= 0) return "#f4e7e6";
  const ratio = views / max;
  if (ratio > 0.45) return "#c13732";
  if (ratio > 0.2) return "#ce635f";
  if (ratio > 0.08) return "#da8f8c";
  if (ratio > 0.02) return "#e7bbb9";
  return "#f4e7e6";
}

// Province pixel-cell map (Figma Province Map asset): geographic cells per
// province, coloured by reach; click a province to select it.
export function DotMap({
  provinces,
  locale,
  selectedCode,
  highlightRegion,
  hrefFor,
  islandLabels,
  ariaLabel,
  className,
}: {
  provinces: ProvinceRow[];
  locale: Locale;
  selectedCode?: string | null;
  highlightRegion?: RegionCode | null;
  hrefFor: (code: string) => string;
  islandLabels: { HS: string; TS: string };
  ariaLabel: string;
  className?: string;
}) {
  const max = Math.max(0, ...provinces.map((p) => p.views));
  const byCode = new Map(provinces.map((p) => [p.province_code, p]));
  const rankByCode = new Map(
    [...provinces].sort((a, b) => b.views - a.views).map((p, i) => [p.province_code, i])
  );
  return (
    <svg viewBox="118 -6 590 502" role="img" aria-label={ariaLabel} className={className}>
      <g aria-hidden="true">
        <line x1="152" y1="34" x2="152" y2="8" stroke="var(--accent)" strokeWidth="1.6" />
        <path d="M147 14 L152 4 L157 14 Z" fill="var(--accent)" />
      </g>
      {PROVINCE_CELLS.map((cell) => {
        const province = byCode.get(cell.code);
        const views = province?.views ?? 0;
        const dimmed =
          highlightRegion != null && province != null && province.mien !== REGION_MIEN[highlightRegion];
        const selected = cell.code === selectedCode;
        return (
          <a
            key={cell.code}
            href={hrefFor(cell.code)}
            aria-label={
              province
                ? `${provinceLabel(province.province_name, locale)} · ${formatCompact(views, locale)}`
                : cell.code
            }
            aria-current={selected ? "true" : undefined}
            style={{ opacity: dimmed ? 0.15 : 1 }}
            className="aw-v2-map-link hover:opacity-70"
          >
            <path
              d={cell.d}
              className="aw-v2-cell"
              style={{ "--cell-delay": `${Math.min(rankByCode.get(cell.code) ?? 20, 20) * 22}ms` } as React.CSSProperties}
              transform={`translate(${cell.x} ${cell.y}) scale(${cell.sx} ${cell.sy})`}
              fill={selected ? "var(--accent)" : mapColor(views, max)}
              stroke={selected ? "var(--v2-ink)" : "none"}
              strokeWidth={selected ? 1.4 : 0}
            />
            {province && (
              <title>
                {`${provinceLabel(province.province_name, locale)} · ${formatCompact(views, locale)}`}
              </title>
            )}
          </a>
        );
      })}
      <text x="486" y="196" fontSize="11" fill="var(--v2-muted)">{islandLabels.HS}</text>
      <text x="452" y="392" fontSize="11" fill="var(--v2-muted)">{islandLabels.TS}</text>
    </svg>
  );
}

// "Chọn tỉnh thành" select trigger with the province list (Figma Picker).
export function ProvincePicker({
  label,
  provinces,
  locale,
  selectedCode,
  hrefFor,
}: {
  label: string;
  provinces: ProvinceRow[];
  locale: Locale;
  selectedCode?: string | null;
  hrefFor: (code: string) => string;
}) {
  const sorted = [...provinces].sort((a, b) =>
    provinceLabel(a.province_name, locale).localeCompare(provinceLabel(b.province_name, locale), locale)
  );
  return (
    <details className="group relative">
      <summary className="flex h-11 w-[200px] cursor-pointer list-none items-center justify-between rounded-full border border-[var(--v2-control-border)] bg-[var(--surface)] py-1 pr-1 pl-4 text-sm font-medium text-[var(--v2-ink)] hover:border-[var(--v2-ink)] [&::-webkit-details-marker]:hidden">
        <span className="truncate">{label}</span>
        <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white">
          <ArrowUpRight className="h-[18px] w-[18px] group-open:hidden" aria-hidden="true" />
          <ChevronDown className="hidden h-[18px] w-[18px] group-open:block" aria-hidden="true" />
        </span>
      </summary>
      <ul className="absolute right-0 z-20 mt-2 max-h-80 w-64 overflow-y-auto rounded-[16px] border border-[var(--v2-border)] bg-[var(--surface)] p-2 shadow-xl">
        {sorted.map((province) => (
          <li key={province.province_code}>
            <a
              href={hrefFor(province.province_code)}
              aria-current={province.province_code === selectedCode ? "true" : undefined}
              className={cn(
                "flex items-center justify-between rounded-[10px] px-3 py-2 text-sm no-underline hover:bg-[var(--surface-subtle)]",
                province.province_code === selectedCode
                  ? "font-bold text-[var(--accent)]"
                  : "text-[var(--v2-ink)]"
              )}
            >
              <span>{provinceLabel(province.province_name, locale)}</span>
              <span className="text-xs text-[var(--v2-muted)]">{formatCompact(province.views, locale)}</span>
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

// Segmented reach indicator (Figma Top 10: dashed segments), animated fill.
export function Segments({ value, max, rank }: { value: number; max: number; rank?: number }) {
  return <AnimatedSegments value={value} max={max} rank={rank} />;
}
