import React from "react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Locale } from "@/lib/i18n/config";
import { formatCompact, provinceLabel, seqColorV2, REGION_MIEN, type ProvinceRow, type RegionCode } from "@/lib/network/shared";
import { ISLAND_TILES, TILE_COLS, TILE_GRID, TILE_ROWS } from "@/lib/network/tiles";
import { cn } from "@/lib/utils";

// Website 2.0 visual language: light, red accent word in headings, black pills.
export function V2Tabs({
  locale,
  active,
  overviewLabel,
  explorerLabel,
}: {
  locale: string;
  active: "overview" | "explorer";
  overviewLabel: string;
  explorerLabel: string;
}) {
  const tab = (isActive: boolean) =>
    cn(
      "inline-flex h-14 items-center border-b-2 px-1 text-[15px] whitespace-nowrap no-underline",
      isActive
        ? "border-[var(--accent)] font-bold text-[var(--accent)]"
        : "border-transparent text-[var(--v2-muted)] hover:text-[var(--v2-ink)]"
    );
  return (
    <nav aria-label="Network" className="border-b border-[var(--v2-border)] bg-[var(--surface)]">
      <div className="aw-container flex gap-8 overflow-x-auto">
        <Link href={`/${locale}/network`} className={tab(active === "overview")}>
          {overviewLabel}
        </Link>
        <Link href={`/${locale}/network/explorer`} className={tab(active === "explorer")}>
          {explorerLabel}
        </Link>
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
        "inline-flex h-11 shrink-0 items-center justify-center rounded-full border px-5 text-sm whitespace-nowrap no-underline transition-colors",
        active
          ? "border-[var(--v2-ink)] bg-[var(--v2-ink)] font-bold text-white"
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

// Dotted province map (Figma Province Map): dot clusters per tile cell.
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
  const CELL = 40;
  const max = Math.max(0, ...provinces.map((p) => p.views));
  const byCode = new Map(provinces.map((p) => [p.province_code, p]));
  const dots = [-12, -4, 4, 12];
  return (
    <svg
      viewBox={`0 0 ${TILE_COLS * CELL} ${TILE_ROWS * CELL}`}
      role="img"
      aria-label={ariaLabel}
      className={className}
    >
      {Object.entries(TILE_GRID).map(([code, cell]) => {
        const province = byCode.get(code);
        const views = province?.views ?? 0;
        const dimmed =
          highlightRegion != null && province != null && province.mien !== REGION_MIEN[highlightRegion];
        const selected = code === selectedCode;
        return (
          <a key={code} href={hrefFor(code)} aria-label={province?.province_name ?? code} style={{ opacity: dimmed ? 0.18 : 1 }}>
            <rect
              x={cell.x * CELL + 2}
              y={cell.y * CELL + 2}
              width={CELL - 4}
              height={CELL - 4}
              rx={8}
              fill={selected ? "rgba(193,55,50,0.10)" : "transparent"}
              stroke={selected ? "var(--accent)" : "transparent"}
              strokeWidth={1.5}
            />
            {dots.map((dx) =>
              dots.map((dy) => (
                <circle
                  key={`${dx}-${dy}`}
                  cx={cell.x * CELL + CELL / 2 + dx}
                  cy={cell.y * CELL + CELL / 2 + dy}
                  r={2.6}
                  fill={seqColorV2(views, max)}
                />
              ))
            )}
            {province && (
              <title>
                {`${provinceLabel(province.province_name, locale)} · ${formatCompact(views, locale)}`}
              </title>
            )}
          </a>
        );
      })}
      {ISLAND_TILES.map((island) => (
        <g key={island.key}>
          <text
            x={island.x * CELL + CELL / 2}
            y={island.y * CELL + CELL / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={11}
            fontWeight={700}
            fill="var(--v2-muted)"
          >
            {island.key}
          </text>
          <title>{islandLabels[island.key]}</title>
        </g>
      ))}
    </svg>
  );
}

// Segmented reach indicator (Figma Top 10: dashed segments).
export function Segments({ value, max }: { value: number; max: number }) {
  const filled = max > 0 ? Math.max(1, Math.round((value / max) * 5)) : 0;
  return (
    <span aria-hidden="true" className="flex shrink-0 gap-1">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className={cn("h-[5px] w-4 rounded-full", i < filled ? "bg-[var(--accent)]" : "bg-[var(--v2-border)]")}
        />
      ))}
    </span>
  );
}
