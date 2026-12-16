import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Info } from "lucide-react";
import { Section } from "@/components/ui/Section";
import { EmptySection, NetworkSubNav, Panel, PillLink, ReachBar } from "@/components/network/parts";
import { TileMap } from "@/components/network/TileMap";
import type { Locale } from "@/lib/i18n/config";
import { getPartnersTop, getProvincesTop, getSnapshot } from "@/lib/network/server";
import {
  aggregateRegions,
  formatBeDate,
  formatCompact,
  formatInt,
  formatPct,
  formatSignedPct,
  parseProvinceCode,
  parseRegion,
  provinceLabel,
  provinceShortName,
  SEQ_COLORS,
  type RegionCode,
} from "@/lib/network/shared";
import { CITY_CODES } from "@/lib/network/tiles";
import { cn } from "@/lib/utils";

function toLocale(value: string): Locale {
  return value === "en" || value === "id" ? value : "vi";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: toLocale(locale), namespace: "network.meta" });
  return { title: t("overviewTitle"), description: t("overviewDesc") };
}

export default async function NetworkOverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: localeParam } = await params;
  const locale = toLocale(localeParam);
  const query = await searchParams;
  const t = await getTranslations({ locale, namespace: "network" });
  const [snapshot, provincesTop, partnersTop] = await Promise.all([
    getSnapshot(),
    getProvincesTop(),
    getPartnersTop(),
  ]);
  const partners = partnersTop?.partners ?? [];
  const maxPartnerViews = Math.max(0, ...partners.map((partner) => partner.views));
  const provinces = provincesTop?.provinces ?? [];
  const byCode = new Map(provinces.map((p) => [p.province_code, p]));
  const totalViews = provinces.reduce((sum, p) => sum + p.views, 0);
  const maxViews = Math.max(0, ...provinces.map((p) => p.views));

  const cityParam = parseProvinceCode(query.city);
  const cityCode =
    cityParam && (CITY_CODES as readonly string[]).includes(cityParam) ? cityParam : CITY_CODES[0];
  const city = byCode.get(cityCode);
  const selectedCode = parseProvinceCode(query.province);
  const selected = selectedCode ? byCode.get(selectedCode) : undefined;
  const highlightRegion = parseRegion(query.region);

  // Link builder preserving the other filters already in the URL.
  const href = (patch: Partial<Record<"city" | "province" | "region", string | null>>) => {
    const next = new URLSearchParams();
    const state = {
      city: cityCode,
      province: selected ? selectedCode : null,
      region: highlightRegion,
      ...patch,
    };
    if (state.city && state.city !== CITY_CODES[0]) next.set("city", state.city);
    if (state.province) next.set("province", state.province);
    if (state.region) next.set("region", state.region);
    const qs = next.toString();
    return `/${locale}/network${qs ? `?${qs}` : ""}`;
  };

  const period = snapshot
    ? { from: formatBeDate(snapshot.from, locale), to: formatBeDate(snapshot.to, locale) }
    : provincesTop
      ? { from: formatBeDate(provincesTop.from, locale), to: formatBeDate(provincesTop.to, locale) }
      : null;
  const regionLabel = (code: RegionCode) =>
    code === "Bac" ? t("common.north") : code === "Trung" ? t("common.central") : t("common.south");
  const empty = <EmptySection title={t("common.emptyTitle")} description={t("common.emptyDesc")} />;

  const statTiles = snapshot
    ? [
        {
          label: t("overview.statReach"),
          value: formatCompact(snapshot.views, locale),
          detail:
            snapshot.growth_pct != null
              ? `${snapshot.growth_pct >= 0 ? "▲" : "▼"} ${formatSignedPct(snapshot.growth_pct, locale)} ${t("common.vsPrev")}`
              : null,
          detailClass:
            snapshot.growth_pct != null && snapshot.growth_pct < 0
              ? "text-[var(--status-error)]"
              : "text-[var(--status-success)]",
        },
        {
          label: t("overview.statAvg"),
          value: `${formatCompact(snapshot.per_day, locale)}${t("common.perDay")} · ${formatInt(snapshot.per_minute, locale)}${t("common.perMinute")}`,
          detail: null,
          detailClass: "",
        },
        {
          label: t("overview.statPlaces"),
          value: formatInt(snapshot.places, locale),
          detail:
            snapshot.places_prev != null && snapshot.places_prev > 0
              ? `${snapshot.places >= snapshot.places_prev ? "▲" : "▼"} ${formatSignedPct(((snapshot.places - snapshot.places_prev) / snapshot.places_prev) * 100, locale)} ${t("common.vsPrev")}`
              : null,
          detailClass: "text-[var(--status-success)]",
        },
        {
          label: t("overview.statPartners"),
          value: snapshot.partners != null ? formatInt(snapshot.partners, locale) : "—",
          detail:
            snapshot.partners != null && snapshot.partners_prev != null && snapshot.partners_prev > 0
              ? `${snapshot.partners >= snapshot.partners_prev ? "▲" : "▼"} ${formatSignedPct(((snapshot.partners - snapshot.partners_prev) / snapshot.partners_prev) * 100, locale)} ${t("common.vsPrev")}`
              : null,
          detailClass: "text-[var(--status-success)]",
        },
        {
          label: t("overview.statProvinces"),
          value: `${snapshot.provinces_covered}/${snapshot.provinces_total}`,
          detail: null,
          detailClass: "",
        },
      ]
    : [];

  return (
    <main id="main-content" data-product="network" className="aw-page flex flex-1 flex-col">
      <NetworkSubNav
        locale={locale}
        active="overview"
        overviewLabel={t("subnav.overview")}
        explorerLabel={t("subnav.explorer")}
      />

      <Section className="py-8 md:py-12 lg:py-14">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,574px)_minmax(0,1fr)] lg:gap-14">
          <div className="flex min-w-0 flex-col gap-5">
            <p className="aw-eyebrow m-0">{t("overview.eyebrow")}</p>
            <h1 className="aw-h1 m-0 lg:text-[56px] lg:leading-[64px]">{t("overview.h1")}</h1>
            <p className="aw-lead m-0">
              {snapshot
                ? t("overview.sub", {
                    places: `${formatCompact(snapshot.places, locale)}+`,
                    provinces: snapshot.provinces_covered,
                  })
                : t("overview.subNoData")}
            </p>

            {city ? (
              <Panel className="border-t-4 border-t-[var(--accent)]">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="aw-h3 m-0">{provinceShortName(city.province_name)}</h2>
                  {snapshot && (
                    <span className="text-sm text-[var(--ink-muted)]">
                      {t("common.updated", { date: formatBeDate(snapshot.asOf.date, locale) })}
                    </span>
                  )}
                </div>
                <dl className="mt-5 grid grid-cols-3 gap-4">
                  {[
                    [t("overview.cityPlaces"), formatInt(city.places, locale)],
                    [t("overview.cityReach"), formatCompact(city.views, locale)],
                    [t("overview.cityPartners"), formatInt(city.partners, locale)],
                  ].map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dd className="aw-num m-0 text-2xl font-extrabold break-words md:text-[32px] md:leading-10">
                        {value}
                      </dd>
                      <dt className="mt-1 text-sm text-[var(--ink-muted)]">{label}</dt>
                    </div>
                  ))}
                </dl>
                <Link
                  href={`/${locale}/network/explorer?province=${city.province_code}`}
                  className="mt-5 inline-block font-bold text-[var(--link)] no-underline hover:underline"
                >
                  {t("overview.openInExplorer", { city: provinceShortName(city.province_name) })} →
                </Link>
              </Panel>
            ) : (
              empty
            )}

            <div className="flex flex-wrap gap-2">
              {CITY_CODES.map((code) => {
                const row = byCode.get(code);
                return (
                  <PillLink key={code} href={href({ city: code })} active={code === cityCode}>
                    {row ? provinceShortName(row.province_name) : code}
                  </PillLink>
                );
              })}
            </div>

            <p className="m-0 text-[15px]">
              {t("overview.productQ")}{" "}
              <Link
                href={`/${locale}/products/awing-network`}
                className="font-bold text-[var(--link)] no-underline hover:underline"
              >
                {t("overview.productLink")} →
              </Link>
            </p>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-[var(--map-water)] px-6 py-6 md:px-10">
            {city && (
              <span className="absolute top-5 left-5 z-10 inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-3.5 py-1.5 text-sm font-bold text-[var(--surface)]">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                {provinceShortName(city.province_name)}
              </span>
            )}
            {provinces.length > 0 ? (
              <TileMap
                provinces={provinces}
                locale={locale}
                selectedCode={cityCode}
                highlightRegion={highlightRegion}
                hrefFor={(code) =>
                  (CITY_CODES as readonly string[]).includes(code)
                    ? href({ city: code })
                    : href({ province: code })
                }
                islandLabels={{ HS: t("common.hoangSa"), TS: t("common.truongSa") }}
                ariaLabel={t("common.mapAria")}
                className="mx-auto block h-auto max-h-[560px] w-full max-w-[420px]"
              />
            ) : (
              empty
            )}
          </div>
        </div>
      </Section>

      <Section background="subtle" className="py-8 md:py-12 lg:py-14">
        <h2 className="aw-h2 m-0">{t("overview.regionsTitle")}</h2>
        {period && <p className="aw-lead mt-2 mb-0">{t("overview.regionsSub", period)}</p>}
        {provinces.length > 0 ? (
          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {aggregateRegions(provinces).map((region) => (
              <Panel key={region.code} className="flex flex-col">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="aw-h3 m-0">{regionLabel(region.code)}</h3>
                  <span className="aw-num text-sm font-bold text-[var(--ink-muted)]">
                    {t("overview.ofReach", { pct: formatPct(region.sharePct, locale) })}
                  </span>
                </div>
                <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5">
                  {[
                    [t("common.reach"), formatCompact(region.views, locale)],
                    [t("overview.avgDay"), formatCompact(region.views / 30, locale)],
                    [t("common.places"), formatInt(region.places, locale)],
                    [t("common.provinces"), formatInt(region.provinces, locale)],
                  ].map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dd className="aw-num m-0 text-2xl font-extrabold break-words">{value}</dd>
                      <dt className="mt-1 text-sm text-[var(--ink-muted)]">{label}</dt>
                    </div>
                  ))}
                </dl>
                <div className="mt-6">
                  <PillLink
                    href={`${href({ region: highlightRegion === region.code ? null : region.code })}#infrastructure`}
                    active={highlightRegion === region.code}
                  >
                    {highlightRegion === region.code
                      ? t("overview.clearHighlight")
                      : t("overview.highlight")}
                  </PillLink>
                </div>
              </Panel>
            ))}
          </div>
        ) : (
          <div className="mt-8">{empty}</div>
        )}
      </Section>

      <Section background="subtle" className="py-8 md:py-12 lg:py-14">
        <h2 className="aw-h2 m-0">{t("overview.numbersTitle")}</h2>
        {snapshot && period && (
          <p className="mt-2 mb-0 text-sm text-[var(--ink-muted)]">
            {t("overview.numbersMeta", {
              ...period,
              date: formatBeDate(snapshot.asOf.date, locale),
            })}
          </p>
        )}
        {snapshot ? (
          <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-3 xl:grid-cols-5">
            {statTiles.map((tile) => (
              <div key={tile.label} className="min-w-0">
                <p className="m-0 text-sm font-bold text-[var(--ink-muted)]">{tile.label}</p>
                <p className="aw-num mt-1 mb-0 text-[32px] leading-10 font-extrabold break-words">
                  {tile.value}
                </p>
                {tile.detail && (
                  <p className={cn("mt-1 mb-0 text-sm font-bold", tile.detailClass)}>{tile.detail}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-8">{empty}</div>
        )}
      </Section>

      <Section className="py-8 md:py-12 lg:py-14">
        <h2 className="aw-h2 m-0">{t("overview.brandsTitle")}</h2>
        <p className="aw-lead mt-2 mb-0">{t("overview.brandsSub")}</p>
        {partners.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {partners.slice(0, 9).map((partner) => (
              <Panel key={partner.workspace_id} className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="aw-h4 m-0">{partner.workspace_name}</h3>
                  <span className="aw-num shrink-0 text-sm font-bold text-[var(--ink-muted)]">
                    #{partner.rank}
                  </span>
                </div>
                {(partner.business_category || partner.workspace_class) && (
                  <p className="m-0 text-sm text-[var(--ink-muted)]">
                    {[partner.business_category, partner.workspace_class]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
                <ReachBar value={partner.views} max={maxPartnerViews} />
                <dl className="grid grid-cols-2 gap-4">
                  <div className="min-w-0">
                    <dd className="aw-num m-0 text-2xl font-extrabold break-words">
                      {formatCompact(partner.views, locale)}
                    </dd>
                    <dt className="mt-1 text-sm text-[var(--ink-muted)]">{t("common.reach")}</dt>
                  </div>
                  <div className="min-w-0">
                    <dd className="aw-num m-0 text-2xl font-extrabold break-words">
                      {formatInt(partner.places, locale)}
                    </dd>
                    <dt className="mt-1 text-sm text-[var(--ink-muted)]">{t("common.places")}</dt>
                  </div>
                </dl>
              </Panel>
            ))}
          </div>
        ) : (
          <div className="mt-8">{empty}</div>
        )}
      </Section>

      <Section id="infrastructure" className="scroll-mt-20 py-8 md:py-12 lg:py-14">
        <h2 className="aw-h2 m-0">{t("overview.byProvinceTitle")}</h2>
        {period && (
          <p className="aw-lead mt-2 mb-0">{t("overview.byProvinceSub", period)}</p>
        )}
        {provinces.length > 0 ? (
          <div className="mt-8">
            <Panel>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="aw-h4 m-0">{t("overview.tileMapTitle")}</h3>
                <span className="text-sm text-[var(--ink-muted)]">{t("overview.tileMapNote")}</span>
              </div>
              <TileMap
                provinces={provinces}
                locale={locale}
                selectedCode={selected?.province_code ?? null}
                highlightRegion={highlightRegion}
                hrefFor={(code) => `${href({ province: code })}#infrastructure`}
                islandLabels={{ HS: t("common.hoangSa"), TS: t("common.truongSa") }}
                ariaLabel={t("common.mapAria")}
                className="mx-auto mt-4 block h-auto w-full max-w-[340px]"
              />
              <div className="mt-4 flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                <span className="font-bold text-[var(--ink)]">{t("overview.legendReach")}</span>
                <span className="flex overflow-hidden rounded" aria-hidden="true">
                  {SEQ_COLORS.map((color) => (
                    <span key={color} className="h-3 w-7" style={{ backgroundColor: color }} />
                  ))}
                </span>
                <span className="aw-num">
                  {formatCompact(Math.min(...provinces.map((p) => p.views)), locale)} –{" "}
                  {formatCompact(maxViews, locale)}+
                </span>
              </div>
              {selected ? (
                <div className="mt-4 rounded-xl bg-[var(--surface-subtle)] p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="m-0 text-lg font-extrabold">
                      {provinceLabel(selected.province_name, locale)}
                    </p>
                    <Link
                      href={`${href({ province: null })}#infrastructure`}
                      className="text-sm text-[var(--ink-muted)] no-underline hover:underline"
                    >
                      {t("overview.clearSelection")}
                    </Link>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-4 text-sm">
                    {[
                      [t("common.reach"), formatCompact(selected.views, locale)],
                      [t("common.places"), formatInt(selected.places, locale)],
                      [
                        t("overview.rankLabel"),
                        `#${selected.rank} / ${provinces.length}`,
                      ],
                      [
                        t("overview.regionLabel"),
                        selected.mien === "Miền Bắc"
                          ? t("common.north")
                          : selected.mien === "Miền Trung"
                            ? t("common.central")
                            : selected.mien === "Miền Nam"
                              ? t("common.south")
                              : selected.mien,
                      ],
                    ].map(([label, value]) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-[var(--ink-muted)]">{label}</dt>
                        <dd className="aw-num m-0 mt-0.5 text-lg font-extrabold break-words">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {selected.top_categories && selected.top_categories.length > 0 && (
                    <p className="mt-4 mb-0 text-sm text-[var(--ink-muted)]">
                      {t("overview.mainGroups", {
                        groups: selected.top_categories.join(" · "),
                      })}
                    </p>
                  )}
                  <p className="mt-3 mb-0 text-sm font-bold">
                    <Link
                      href={`/${locale}/network/explorer?province=${selected.province_code}`}
                      className="text-[var(--link)] no-underline hover:underline"
                    >
                      {t("overview.viewInExplorer")} →
                    </Link>
                  </p>
                </div>
              ) : (
                <p className="mt-4 mb-0 rounded-xl bg-[var(--surface-subtle)] p-4 text-sm text-[var(--ink-muted)]">
                  {t("overview.selectHint")}
                </p>
              )}
            </Panel>

          </div>
        ) : (
          <div className="mt-8">{empty}</div>
        )}
      </Section>

      <Section background="subtle" className="py-8 md:py-12 lg:py-14">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="aw-h2 m-0">{t("overview.top10")}</h2>
          {period && (
            <span className="text-sm text-[var(--ink-muted)]">{t("overview.byReach", period)}</span>
          )}
        </div>
        {provinces.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {provinces.slice(0, 10).map((province) => (
              <Panel
                key={province.province_code}
                className={cn(
                  "flex flex-col gap-3",
                  province.province_code === selected?.province_code &&
                    "border-[var(--accent)] bg-[var(--accent-subtle)]"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="aw-h4 m-0">
                    <Link
                      href={`${href({ province: province.province_code })}#infrastructure`}
                      className="text-[var(--ink)] no-underline hover:text-[var(--link)] hover:underline"
                    >
                      {provinceLabel(province.province_name, locale)}
                    </Link>
                  </h3>
                  <span className="aw-num shrink-0 text-sm font-bold text-[var(--ink-muted)]">
                    #{province.rank}
                  </span>
                </div>
                <ReachBar value={province.views} max={maxViews} />
                <dl className="grid grid-cols-2 gap-x-3 gap-y-4">
                  {[
                    [t("common.reach"), formatCompact(province.views, locale)],
                    [t("common.places"), formatInt(province.places, locale)],
                    [t("common.partners"), formatInt(province.partners, locale)],
                    [
                      t("common.share"),
                      totalViews > 0
                        ? formatPct((province.views / totalViews) * 100, locale)
                        : "—",
                    ],
                  ].map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dd className="aw-num m-0 text-lg font-extrabold break-words">{value}</dd>
                      <dt className="mt-1 text-sm text-[var(--ink-muted)]">{label}</dt>
                    </div>
                  ))}
                </dl>
              </Panel>
            ))}
          </div>
        ) : (
          <div className="mt-8">{empty}</div>
        )}
      </Section>

      <Section className="py-0">
        <p className="mt-6 mb-0 flex flex-wrap items-center gap-2 text-sm text-[var(--ink-muted)]">
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t("overview.footnote")}
          <Link
            href={`/${locale}/network/explorer#methodology`}
            className="font-bold text-[var(--link)] no-underline hover:underline"
          >
            {t("overview.methodology")}
          </Link>
        </p>
      </Section>

      <Section className="py-8 md:py-12">
        <div
          data-theme="dark"
          className="flex flex-col gap-6 rounded-2xl bg-[var(--surface)] px-6 py-8 text-[var(--ink)] md:px-10 lg:flex-row lg:items-center lg:justify-between"
        >
          <div className="max-w-[680px]">
            <h2 className="aw-h2 m-0 text-[var(--ink)]">{t("overview.ctaTitle")}</h2>
            <p className="mt-2 mb-0 text-base leading-6 text-[var(--ink-muted)]">{t("overview.ctaSub")}</p>
          </div>
          <Link
            href={`/${locale}/network/explorer`}
            className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] px-7 text-base font-bold text-[var(--accent-hover)] no-underline transition-colors hover:bg-[var(--surface-subtle)]"
          >
            {t("overview.ctaButton")}
          </Link>
        </div>
      </Section>
    </main>
  );
}
