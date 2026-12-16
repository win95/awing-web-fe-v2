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
  const brandParam = typeof query.brand === "string" ? query.brand : null;
  const href = (patch: Partial<Record<"city" | "province" | "region" | "brand", string | null>>) => {
    const next = new URLSearchParams();
    const state = {
      city: cityCode,
      province: selected ? selectedCode : null,
      region: highlightRegion,
      brand: brandParam,
      ...patch,
    };
    if (state.city && state.city !== CITY_CODES[0]) next.set("city", state.city);
    if (state.province) next.set("province", state.province);
    if (state.region) next.set("region", state.region);
    if (state.brand) next.set("brand", state.brand);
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
        { label: t("overview.kpiReachMonth"), value: formatCompact(snapshot.views, locale), accent: false },
        { label: t("overview.statPlaces"), value: `${formatInt(snapshot.places, locale)}+`, accent: true },
        {
          label: t("overview.statPartners"),
          value: snapshot.partners != null ? `${formatInt(snapshot.partners, locale)}+` : "—",
          accent: false,
        },
        {
          label: t("overview.kpiGrowth"),
          value: snapshot.growth_pct != null ? formatSignedPct(snapshot.growth_pct, locale) : "—",
          accent: false,
        },
      ]
    : [];

  const regions = aggregateRegions(provinces);
  const activeRegion = highlightRegion ? regions.find((r) => r.code === highlightRegion) : undefined;
  const brandCategories = [...new Set(partners.map((x) => x.business_category).filter(Boolean))] as string[];
  const activeBrand = brandParam && brandCategories.includes(brandParam) ? brandParam : brandCategories[0];
  const brandPartners = activeBrand ? partners.filter((x) => x.business_category === activeBrand) : partners;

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

          <div className="relative overflow-hidden rounded-2xl bg-[#e4edfe] px-6 py-6 md:px-10">
            {city && (
              <span className="absolute top-5 left-5 z-10 inline-flex items-center gap-2 rounded-full bg-[#111318] px-3.5 py-1.5 text-sm font-bold text-white">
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

      <Section className="py-8 md:py-12 lg:py-14">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="aw-h2 m-0">{t("overview.regionsTitle")}</h2>
          {period && <span className="text-sm text-[var(--ink-muted)]">{t("overview.byReach", period)}</span>}
        </div>
        <p className="aw-lead mt-2 mb-0">{t("overview.regionsSub")}</p>
        {provinces.length > 0 ? (
          <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap gap-2">
                <PillLink href={href({ region: null })} active={!highlightRegion}>
                  {t("common.nationwide")}
                </PillLink>
                {regions.map((region) => (
                  <PillLink
                    key={region.code}
                    href={href({ region: region.code })}
                    active={highlightRegion === region.code}
                  >
                    {regionLabel(region.code)}
                  </PillLink>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href={`/${locale}/network/explorer${highlightRegion ? `?region=${highlightRegion}` : ""}`}
                  className="inline-flex min-h-11 items-center rounded-full bg-[var(--accent)] px-6 font-bold text-white no-underline"
                >
                  {t("overview.regionsCta")} ↗
                </Link>
                <Link
                  href={`${href({})}#infrastructure`}
                  className="font-bold text-[var(--accent)] no-underline hover:underline"
                >
                  {t("overview.regionsExplore")} ↗
                </Link>
              </div>
              <dl className="grid grid-cols-3 gap-4">
                {[
                  [t("common.reach"), formatCompact(activeRegion?.views ?? totalViews, locale)],
                  [t("common.places"), formatInt(activeRegion?.places ?? provinces.reduce((a, x) => a + x.places, 0), locale)],
                  [t("common.partners"), formatInt(activeRegion?.partners ?? provinces.reduce((a, x) => a + x.partners, 0), locale)],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dd className="aw-num m-0 text-2xl font-extrabold break-words">{value}</dd>
                    <dt className="mt-1 text-sm text-[var(--ink-muted)]">{label}</dt>
                  </div>
                ))}
              </dl>
            </div>
            <div className="flex min-h-[320px] flex-col justify-between rounded-2xl bg-[var(--accent-subtle)] p-8">
              <div>
                <p className="m-0 text-lg font-bold">
                  {activeRegion ? regionLabel(activeRegion.code) : t("common.nationwide")}
                </p>
                <p className="aw-num mt-2 mb-0 text-[56px] leading-none font-extrabold text-[var(--accent)]">
                  {formatPct(activeRegion?.sharePct ?? 100, locale, 0)}
                </p>
                <p className="mt-2 mb-0 text-sm text-[var(--ink-muted)]">{t("overview.regionsShareLabel")}</p>
              </div>
              <div>
                <p className="m-0 text-sm text-[var(--ink-muted)]">{t("common.provinces")}</p>
                <p className="aw-num mt-1 mb-0 text-2xl font-extrabold">
                  {activeRegion?.provinces ?? provinces.length}/{provinces.length}
                </p>
              </div>
            </div>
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
          <>
            <div className="mt-8 grid grid-cols-2 overflow-hidden rounded-2xl border border-[var(--border)] lg:grid-cols-4">
              {statTiles.map((tile) => (
                <div
                  key={tile.label}
                  className={cn(
                    "min-w-0 p-6 md:p-8",
                    tile.accent ? "bg-[var(--accent)] text-white" : "bg-[var(--surface)]"
                  )}
                >
                  <p className={cn("m-0 text-sm", tile.accent ? "text-white/85" : "text-[var(--ink-muted)]")}>
                    {tile.label}
                  </p>
                  <p className="aw-num mt-3 mb-0 text-[30px] leading-none font-extrabold whitespace-nowrap sm:text-[40px]">
                    {tile.value}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[var(--accent-subtle)] px-6 py-6 md:px-8">
              <div>
                <p className="m-0 text-lg font-extrabold">{t("overview.kpiCtaTitle")}</p>
                <p className="mt-1 mb-0 text-sm text-[var(--ink-muted)]">{t("overview.kpiCtaSub")}</p>
              </div>
              <Link
                href={`/${locale}/contact`}
                className="font-bold text-[var(--accent)] no-underline hover:underline"
              >
                {t("overview.kpiCtaLink")} ↗
              </Link>
            </div>
          </>
        ) : (
          <div className="mt-8">{empty}</div>
        )}
      </Section>

      <Section className="py-8 md:py-12 lg:py-14">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="aw-h2 m-0">{t("overview.brandsTitle")}</h2>
          {partners.length > 0 && (
            <span className="text-sm text-[var(--ink-muted)]">
              {t("overview.brandsGroups", { count: partners.length, groups: brandCategories.length })}
            </span>
          )}
        </div>
        <p className="aw-lead mt-2 mb-0">{t("overview.brandsSub")}</p>
        {partners.length > 0 ? (
          <>
            <div className="mt-6 flex flex-wrap gap-2">
              {brandCategories.map((category) => (
                <PillLink
                  key={category}
                  href={`${href({ brand: category })}#brands`}
                  active={category === activeBrand}
                >
                  {category}
                </PillLink>
              ))}
            </div>
            <div id="brands" className="mt-6 scroll-mt-24 rounded-2xl bg-[var(--surface-subtle)] p-6 md:p-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="aw-h3 m-0">{activeBrand}</h3>
                <span className="aw-num text-sm font-bold text-[var(--ink-muted)]">
                  {t("overview.brandsInGroup", { count: brandPartners.length })}
                </span>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {brandPartners.slice(0, 12).map((partner) => (
                  <span
                    key={partner.workspace_id}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold"
                    title={`${t("common.reach")}: ${formatCompact(partner.views, locale)} · ${t("common.places")}: ${formatInt(partner.places, locale)}`}
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-subtle)] text-xs font-extrabold text-[var(--accent)]"
                    >
                      {partner.workspace_name.trim().charAt(0).toUpperCase()}
                    </span>
                    {partner.workspace_name}
                  </span>
                ))}
              </div>
              <p className="mt-5 mb-0">
                <Link
                  href={`/${locale}/network/explorer`}
                  className="font-bold text-[var(--accent)] no-underline hover:underline"
                >
                  {t("overview.brandsExplore")} ↗
                </Link>
              </p>
            </div>
          </>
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
          className="flex flex-col gap-6 rounded-2xl bg-[#111318] px-6 py-8 text-white md:px-10 lg:flex-row lg:items-center lg:justify-between"
        >
          <div className="max-w-[680px]">
            <h2 className="aw-h2 m-0 text-white">{t("overview.ctaTitle")}</h2>
            <p className="mt-2 mb-0 text-base leading-6 text-white/80">{t("overview.ctaSub")}</p>
          </div>
          <Link
            href={`/${locale}/network/explorer`}
            className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-white px-7 text-base font-bold text-[#891e16] no-underline transition-colors hover:bg-[#f2f2f2]"
          >
            {t("overview.ctaButton")}
          </Link>
        </div>
      </Section>
    </main>
  );
}
