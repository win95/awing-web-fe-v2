import React from "react";
import type { Locale } from "@/lib/i18n/config";
import {
  formatCompact,
  provinceLabel,
  seqColor,
  seqTextColor,
  REGION_MIEN,
  type ProvinceRow,
  type RegionCode,
} from "@/lib/network/shared";
import { ISLAND_TILES, TILE_COLS, TILE_GRID, TILE_ROWS } from "@/lib/network/tiles";

const CELL = 40;
const TILE = 35;

// SVG tile map: one tile per province, red sequential scale by reach.
export function TileMap({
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
  hrefFor?: (code: string) => string;
  islandLabels: { HS: string; TS: string };
  ariaLabel: string;
  className?: string;
}) {
  const max = Math.max(0, ...provinces.map((p) => p.views));
  const byCode = new Map(provinces.map((p) => [p.province_code, p]));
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
        const selected = code === selectedCode;
        const dimmed =
          highlightRegion != null && province != null && province.mien !== REGION_MIEN[highlightRegion];
        const tile = (
          <g opacity={dimmed ? 0.22 : 1}>
            <rect
              x={cell.x * CELL + (CELL - TILE) / 2}
              y={cell.y * CELL + (CELL - TILE) / 2}
              width={TILE}
              height={TILE}
              rx={7}
              fill={seqColor(views, max)}
              stroke={selected ? "var(--ink)" : "var(--border)"}
              strokeWidth={selected ? 2.5 : 1}
            />
            <text
              x={cell.x * CELL + CELL / 2}
              y={cell.y * CELL + CELL / 2}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={cell.abbr.length > 3 ? 9 : 11}
              fontWeight={700}
              fill={seqTextColor(views, max)}
            >
              {cell.abbr}
            </text>
            {province && (
              <title>
                {`${provinceLabel(province.province_name, locale)} · ${formatCompact(views, locale)}`}
              </title>
            )}
          </g>
        );
        return hrefFor ? (
          <a key={code} href={hrefFor(code)} aria-label={province?.province_name ?? code}>
            {tile}
          </a>
        ) : (
          <g key={code}>{tile}</g>
        );
      })}
      {ISLAND_TILES.map((island) => (
        <g key={island.key}>
          <rect
            x={island.x * CELL + (CELL - TILE) / 2}
            y={island.y * CELL + (CELL - TILE) / 2}
            width={TILE}
            height={TILE}
            rx={7}
            fill="rgba(255,255,255,0.55)"
            stroke="var(--ink-muted)"
            strokeDasharray="4 3"
            strokeWidth={1.2}
          />
          <text
            x={island.x * CELL + CELL / 2}
            y={island.y * CELL + CELL / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={11}
            fontWeight={700}
            fill="var(--ink-muted)"
          >
            {island.key}
          </text>
          <title>{islandLabels[island.key]}</title>
        </g>
      ))}
    </svg>
  );
}
