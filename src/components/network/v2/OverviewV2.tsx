import React from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowUpRight, Info, Sparkles } from "lucide-react";
import { Section } from "@/components/ui/Section";
import { LeadCtaButton } from "@/components/lead/v2/LeadDialogV2";
import { DotMap, ProvincePicker, Segments, V2Empty, V2Pill, V2Tabs, V2Title } from "./parts";
import { AnimatedNumber, Crossfade, FlipList, MotionScope, Reveal, SlideIndicator } from "./motion";
import type { Locale } from "@/lib/i18n/config";
import { getPartnersTop, getProvincesTop, getSnapshot } from "@/lib/network/server";
import { getAuthState } from "@/lib/auth/session";
import { getPartnerLogos, networkV2HeroImages, normalizeBrandName } from "@/lib/network/strapi";
import { BRAND_ASSETS } from "@/lib/brand-assets";
import {
  aggregateRegions,
  formatBeDate,
  formatCompact,
  formatInt,
  parseProvinceCode,
  parseRegion,
  provinceLabel,
  SEQ_COLORS_V2,
  type RegionCode,
} from "@/lib/network/shared";
import { cn } from "@/lib/utils";

// Website 2.0 "Tổng quan v2" (Figma 5j55JZtsd4WvhuZ1ZKlaYl, Desktop/Mobile
// Light): Network Tabs -> Regions Stage -> KPI -> Venue Brands -> Province
// Map -> Top 10 Grid -> CTA Banner. Fresh implementation; data layer shared.
export async function NetworkOverviewV2({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: localeParam } = await params;
  const locale: Locale = localeParam === "en" || localeParam === "id" ? localeParam : "vi";
  const query = await searchParams;
  const t = await getTranslations({ locale, namespace: "network" });
  const auth = await getAuthState();
  const [snapshot, provincesTop, partnersTop, partnerLogos] = await Promise.all([
    getSnapshot(),
    getProvincesTop(),
    getPartnersTop(),
    getPartnerLogos(locale),
  ]);
  const heroImages = networkV2HeroImages();
  const partners = partnersTop?.partners ?? [];
  const provinces = provincesTop?.provinces ?? [];
  const byCode = new Map(provinces.map((p) => [p.province_code, p]));
  const totalViews = provinces.reduce((sum, p) => sum + p.views, 0);
  const maxViews = Math.max(0, ...provinces.map((p) => p.views));
  const selectedCode = parseProvinceCode(query.province);
  const selected = selectedCode ? byCode.get(selectedCode) : undefined;
  const region = parseRegion(query.region);
  const brandParam = typeof query.brand === "string" ? query.brand : null;

  const href = (patch: Partial<Record<"province" | "region" | "brand", string | null>>) => {
    const next = new URLSearchParams();
    const state = { province: selected ? selectedCode : null, region, brand: brandParam, ...patch };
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
  const empty = <V2Empty title={t("common.emptyTitle")} description={t("common.emptyDesc")} />;
  const periodNote = period ? (
    <span className="text-sm text-[var(--v2-muted)]">{t("v2.periodAvg", period)}</span>
  ) : null;

  const regions = aggregateRegions(provinces);
  const activeRegion = region ? regions.find((r) => r.code === region) : undefined;
  const brandCategories = [...new Set(partners.map((x) => x.business_category).filter(Boolean))] as string[];
  const activeBrand = brandParam && brandCategories.includes(brandParam) ? brandParam : brandCategories[0];
  const brandPartners = activeBrand ? partners.filter((x) => x.business_category === activeBrand) : partners;

  const kpis = snapshot
    ? [
        { label: t("v2.kpiReach"), value: snapshot.views, format: "compact" as const, suffix: "", accent: false },
        { label: t("v2.kpiPlaces"), value: snapshot.places, format: "int" as const, suffix: "+", accent: true },
        {
          label: t("v2.kpiPartners"),
          value: snapshot.partners,
          format: "int" as const,
          suffix: "+",
          accent: false,
        },
        {
          label: t("v2.kpiGrowth"),
          value: snapshot.growth_pct,
          format: "signedPct" as const,
          suffix: "",
          accent: false,
        },
      ]
    : [];

  return (
    <main id="main-content" data-product="network" data-version="v2" className="flex flex-1 flex-col bg-[var(--surface)]">
      <V2Tabs locale={locale} active="overview" overviewLabel={t("v2.tabsOverview")} explorerLabel={t("v2.tabsExplore")} />
      <MotionScope>

      {/* Regions Stage */}
      <Section className="py-10 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <V2Title a={t("v2.regionsTitleA")} b={t("v2.regionsTitleB")} />
          {periodNote}
        </div>
        <p className="mt-3 mb-0 text-base text-[var(--v2-muted)]">{t("v2.regionsSub")}</p>
        {provinces.length > 0 ? (
          <Reveal className="mt-8"><div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)_minmax(0,380px)]">
            <div className="flex min-w-0 flex-col items-start gap-5">
              <SlideIndicator className="flex flex-wrap gap-2">
                <V2Pill href={href({ region: null })} active={!region}>
                  {t("common.nationwide")}
                </V2Pill>
                {regions.map((r) => (
                  <V2Pill key={r.code} href={href({ region: r.code })} active={region === r.code}>
                    {regionLabel(r.code)}
                  </V2Pill>
                ))}
              </SlideIndicator>
              <div className="flex flex-wrap items-center gap-4">
                <LeadCtaButton source="network-v2-regions" label={t("v2.regionsCta")} />
                <Link
                  href={`/${locale}/network/explorer${region ? `?region=${region}` : ""}`}
                  className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[var(--accent)] no-underline hover:underline"
                >
                  {t("v2.explore")}
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <dl className="grid w-full grid-cols-3 gap-4">
                {[
                  { label: t("common.reach"), value: activeRegion?.views ?? totalViews, format: "compact" as const },
                  { label: t("common.places"), value: activeRegion?.places ?? provinces.reduce((a, x) => a + x.places, 0), format: "int" as const },
                  { label: t("common.partners"), value: activeRegion?.partners ?? provinces.reduce((a, x) => a + x.partners, 0), format: "int" as const },
                ].map((item, i) => (
                  <div key={item.label} className="min-w-0">
                    <dd className="aw-num m-0 text-2xl font-medium break-words">
                      <AnimatedNumber value={item.value} format={item.format} locale={locale} delay={i * 40} />
                    </dd>
                    <dt className="mt-1 text-sm text-[var(--v2-muted)]">{item.label}</dt>
                  </div>
                ))}
              </dl>
            </div>
            <div className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-[24px] bg-[var(--v2-region-art)] p-8">
              {/* eslint-disable-next-line @next/next/no-img-element -- decorative brand asset */}
              <img src={BRAND_ASSETS.symbol.color} alt="" aria-hidden="true" className="pointer-events-none absolute -right-10 -bottom-14 w-64 opacity-[0.08]" />
              <div>
                <p className="m-0 text-xl font-medium">
                  <Crossfade changeKey={region ?? "all"}>
                    {activeRegion ? regionLabel(activeRegion.code) : t("common.nationwide")}
                  </Crossfade>
                </p>
                <p className="aw-num mt-2 mb-0 text-[56px] leading-none font-medium text-[var(--accent)]">
                  <AnimatedNumber value={activeRegion?.sharePct ?? 100} format="pct0" locale={locale} />
                </p>
                <div aria-hidden="true" className="mt-4 h-1.5 overflow-hidden rounded-full bg-[var(--v2-border)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-[560ms] ease-[cubic-bezier(0.2,0,0,1)]"
                    style={{ width: `${Math.min(100, Math.max(0, activeRegion?.sharePct ?? 100))}%` }}
                  />
                </div>
                <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.regionsShare")}</p>
              </div>
              <div>
                <p className="m-0 text-sm text-[var(--v2-muted)]">{t("common.provinces")}</p>
                <p className="aw-num mt-1 mb-0 text-[28px] font-medium">
                  <AnimatedNumber value={activeRegion?.provinces ?? provinces.length} locale={locale} />/{provinces.length}
                </p>
              </div>
            </div>
            <div className="relative hidden min-h-[380px] overflow-hidden rounded-[24px] bg-[var(--v2-region-art)] lg:block">
              {heroImages.regions ? (
                // eslint-disable-next-line @next/next/no-img-element -- config-supplied hero photo
                <img key={region ?? "all"} src={heroImages.regions} alt="" className="aw-v2-crossfade absolute inset-0 h-full w-full object-cover" />
              ) : (
              <DotMap
                provinces={provinces}
                locale={locale}
                highlightRegion={region}
                hrefFor={(code) => href({ province: code })}
                islandLabels={{ HS: t("common.hoangSa"), TS: t("common.truongSa") }}
                ariaLabel={t("common.mapAria")}
                className="absolute inset-0 mx-auto h-full w-auto max-w-full p-6"
              />
              )}
            </div>
          </div></Reveal>
        ) : (
          <div className="mt-8">{empty}</div>
        )}
      </Section>

      {/* KPI Section */}
      <Section className="py-10 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <V2Title a={t("v2.kpiTitleA")} b={t("v2.kpiTitleB")} />
          {periodNote}
        </div>
        {snapshot ? (
          <>
            <Reveal className="mt-10">
            <div className="grid grid-cols-2 border-t border-[var(--v2-border)] lg:grid-cols-4">
              {kpis.map((kpi, i) => (
                <div
                  key={kpi.label}
                  className={cn("min-w-0 p-6 md:p-8", kpi.accent ? "bg-[var(--accent)] text-white" : "bg-[var(--surface)]")}
                >
                  <p className={cn("m-0 flex items-center gap-1.5 text-sm", kpi.accent ? "text-white/85" : "text-[var(--v2-muted)]")}>
                    {kpi.label}
                    <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </p>
                  <p className="aw-num mt-4 mb-0 text-[30px] leading-none font-medium whitespace-nowrap sm:text-[44px]">
                    {kpi.value != null ? (
                      <AnimatedNumber value={kpi.value} format={kpi.format} locale={locale} suffix={kpi.suffix} duration={600} delay={i * 40} />
                    ) : (
                      "—"
                    )}
                  </p>
                </div>
              ))}
            </div>
            </Reveal>
            {auth.tier === "account" && (
              <p className="aw-num mt-4 mb-0 text-sm text-[var(--v2-muted)]">
                {t("v2.kpiAvgDayMinute", { perDay: formatInt(snapshot.per_day, locale), perMinute: formatInt(snapshot.per_minute, locale) })}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[24px] bg-[var(--v2-region-card)] px-6 py-7 md:px-10">
              <div>
                <p className="m-0 text-xl font-medium">{t("v2.kpiCtaTitle")}</p>
                <p className="mt-1 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.kpiCtaSub")}</p>
              </div>
              <LeadCtaButton source="network-v2-kpi" label={t("v2.kpiCtaLink")} variant="text" />
            </div>
          </>
        ) : (
          <div className="mt-8">{empty}</div>
        )}
      </Section>

      {/* Venue Brands Section */}
      <Section className="py-10 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <V2Title a={t("v2.brandsTitleA")} b={t("v2.brandsTitleB")} />
          {partners.length > 0 && (
            <p className="m-0 flex items-baseline gap-2">
              <span className="aw-num text-[44px] leading-none font-medium"><AnimatedNumber value={partners.length} locale={locale} /></span>
              <span className="text-sm text-[var(--v2-muted)]">
                {t("v2.brandsCount", { groups: brandCategories.length })}
              </span>
            </p>
          )}
        </div>
        {partners.length > 0 ? (
          <>
            <SlideIndicator className="mt-8 flex gap-2 overflow-x-auto pb-1">
              {brandCategories.map((category) => (
                <V2Pill key={category} href={`${href({ brand: category })}#brands`} active={category === activeBrand}>
                  {category}
                </V2Pill>
              ))}
            </SlideIndicator>
            <div
              id="brands"
              className="relative mt-5 flex min-h-[320px] scroll-mt-24 flex-col justify-end overflow-hidden rounded-[24px] bg-gradient-to-br from-[#3a2320] via-[#6e2b24] to-[#a12721] p-6 text-white md:min-h-[420px] md:p-10"
            >
              {heroImages.brands ? (
                // eslint-disable-next-line @next/next/no-img-element -- config-supplied hero photo
                <img key={activeBrand ?? "brands"} src={heroImages.brands} alt="" className="aw-v2-crossfade absolute inset-0 h-full w-full object-cover" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- decorative brand asset
                <img src={BRAND_ASSETS.pattern.circle} alt="" aria-hidden="true" className="pointer-events-none absolute -top-24 -right-16 w-96 opacity-25" />
              )}
              <div className="relative flex flex-wrap items-end justify-between gap-4">
                <h3 className="m-0 text-[34px] leading-tight font-medium md:text-[52px]">
                  <Crossfade changeKey={activeBrand ?? ""}>{activeBrand}</Crossfade>
                </h3>
                <p className="m-0 text-right">
                  <span className="aw-num block text-[44px] leading-none font-medium"><AnimatedNumber value={brandPartners.length} locale={locale} /></span>
                  <span className="text-sm text-white/80">{t("v2.brandsInGroup")}</span>
                </p>
              </div>
            </div>
            <FlipList className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {brandPartners.slice(0, 10).map((partner) => (
                <div
                  key={partner.workspace_id}
                  data-flip-key={partner.workspace_id}
                  className="flex min-h-16 items-center justify-center rounded-xl border border-[var(--v2-border)] bg-[var(--surface)] px-3 py-3 text-center"
                  title={`${t("common.reach")}: ${formatCompact(partner.views, locale)} · ${t("common.places")}: ${formatInt(partner.places, locale)}`}
                >
                  {partnerLogos.get(normalizeBrandName(partner.workspace_name)) ? (
                    // eslint-disable-next-line @next/next/no-img-element -- Strapi media logo, host from env
                    <img
                      src={partnerLogos.get(normalizeBrandName(partner.workspace_name))}
                      alt={partner.workspace_name}
                      className="max-h-9 w-auto max-w-full object-contain"
                      loading="lazy"
                    />
                  ) : (
                    <span className="text-sm font-bold break-words">{partner.workspace_name}</span>
                  )}
                </div>
              ))}
            </FlipList>
            <p className="mt-6 mb-0">
              <Link
                href={`/${locale}/network/explorer`}
                className="inline-flex items-center gap-2 text-sm font-bold text-[var(--accent)] no-underline hover:underline"
              >
                {t("v2.brandsExplore")}
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)] text-white">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </p>
          </>
        ) : (
          <div className="mt-8">{empty}</div>
        )}
      </Section>

      {/* Province Map */}
      <Section id="infrastructure" className="scroll-mt-20 py-10 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <V2Title a={t("v2.mapTitleA")} b={t("v2.mapTitleB")} />
          {periodNote}
        </div>
        {provinces.length > 0 ? (
          <Reveal className="mt-10"><div className="rounded-[24px] border border-[var(--v2-border)] p-6 md:p-10">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className="m-0 text-2xl font-medium">{t("v2.mapCount", { count: provinces.length })}</h3>
                <p className="mt-2 mb-0 flex items-center gap-2 text-sm text-[var(--v2-muted)]">
                  <Sparkles className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  {t("v2.mapHint")}
                </p>
              </div>
              <ProvincePicker
                label={selected ? provinceLabel(selected.province_name, locale) : t("v2.mapPick")}
                provinces={provinces}
                locale={locale}
                selectedCode={selected?.province_code ?? null}
                hrefFor={(code) => `${href({ province: code })}#infrastructure`}
              />
            </div>
            <div className="mt-2 grid items-start gap-8 lg:grid-cols-[minmax(0,499px)_minmax(0,1fr)]">
              <DotMap
                provinces={provinces}
                locale={locale}
                selectedCode={selected?.province_code ?? null}
                highlightRegion={region}
                hrefFor={(code) => `${href({ province: code })}#infrastructure`}
                islandLabels={{ HS: t("common.hoangSa"), TS: t("common.truongSa") }}
                ariaLabel={t("common.mapAria")}
                className="mx-auto block h-auto w-full max-w-[499px]"
              />
              <div className="relative overflow-hidden rounded-[24px] border border-[var(--v2-border)] bg-[#f5f6f7] p-8 lg:mt-16">
                <span aria-hidden="true" className="pointer-events-none absolute -right-6 -bottom-24 text-[340px] leading-none font-bold text-[var(--accent)] opacity-[0.07] select-none">A</span>
                {period && (
                  <p className="m-0 text-xs text-[var(--v2-muted)]">{t("v2.periodAvg", period)}</p>
                )}
                <h3 className="mt-2 mb-0 text-2xl font-medium">
                  <Crossfade changeKey={selected?.province_code ?? "all"}>
                    {selected ? provinceLabel(selected.province_name, locale) : t("v2.mapNationwide")}
                  </Crossfade>
                </h3>
                <p className="aw-num mt-3 mb-0 text-[56px] leading-none font-medium text-[var(--accent)]">
                  {selected && totalViews <= 0 ? (
                    "—"
                  ) : (
                    <AnimatedNumber
                      value={selected ? (selected.views / totalViews) * 100 : 100}
                      format={selected ? "pct1" : "pct0"}
                      locale={locale}
                    />
                  )}
                </p>
                <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">
                  {selected ? t("v2.kpiReach") : t("v2.mapCoverage")}
                </p>
                {selected && (
                  <p className="mt-1 mb-0 text-sm font-bold text-[var(--accent)]">{t("v2.mapInsightSub")}</p>
                )}
                {selected ? (
                  <dl className="mt-6 grid grid-cols-3 gap-4">
                    {[
                      { label: t("common.reach"), value: selected.views, format: "compact" as const },
                      { label: t("v2.kpiPlaces"), value: selected.places, format: "int" as const },
                      {
                        label: t("v2.mapPlacesShare"),
                        value:
                          provinces.reduce((a, x) => a + x.places, 0) > 0
                            ? (selected.places / provinces.reduce((a, x) => a + x.places, 0)) * 100
                            : null,
                        format: "pct1" as const,
                      },
                    ].map((item, i) => (
                      <div key={item.label} className="min-w-0">
                        <dd className="aw-num m-0 text-xl font-medium break-words">
                          {item.value != null ? (
                            <AnimatedNumber value={item.value} format={item.format} locale={locale} delay={i * 40} />
                          ) : (
                            "—"
                          )}
                        </dd>
                        <dt className="mt-1 text-sm text-[var(--v2-muted)]">{item.label}</dt>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="mt-4 mb-0 max-w-md text-[15px] leading-6 text-[var(--v2-muted)]">
                    {t("v2.mapDesc")}
                  </p>
                )}
                <p className="mt-7 mb-0 flex items-center justify-between gap-3">
                  <Link
                    href={
                      selected
                        ? `/${locale}/network/explorer?province=${selected.province_code}`
                        : `/${locale}/network/explorer`
                    }
                    className="text-sm font-bold text-[var(--v2-ink)] no-underline hover:underline"
                  >
                    {selected
                      ? t("v2.mapExploreProvince", { province: provinceLabel(selected.province_name, locale) })
                      : t("v2.mapExploreAll")}
                  </Link>
                  {selected && (
                    <Link
                      href={`${href({ province: null })}#infrastructure`}
                      className="text-sm text-[var(--v2-muted)] no-underline hover:underline"
                    >
                      {t("overview.clearSelection")}
                    </Link>
                  )}
                </p>
              </div>
            </div>
            <div className="mt-8 border-t border-[var(--v2-border)] pt-5">
              <p className="m-0 text-sm text-[var(--v2-muted)]">{t("v2.legendReach")}</p>
              <div className="mt-2 flex items-center justify-between gap-4 text-sm text-[var(--v2-muted)]">
                <span>{t("v2.legendSmall")}</span>
                <span className="flex gap-1" aria-hidden="true">
                  {SEQ_COLORS_V2.map((color) => (
                    <span key={color} className="h-[5px] w-5 rounded-full sm:w-8" style={{ backgroundColor: color }} />
                  ))}
                </span>
                <span>{t("v2.legendLarge")}</span>
              </div>
            </div>
          </div></Reveal>
        ) : (
          <div className="mt-8">{empty}</div>
        )}
      </Section>

      {/* Top 10 Grid */}
      <Section className="py-10 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <V2Title a={t("v2.top10TitleA")} b={t("v2.top10TitleB")} />
          {periodNote}
        </div>
        {provinces.length > 0 ? (
          <>
            <FlipList as="ol" className="mt-10 grid list-none gap-x-14 p-0 md:grid-cols-2">
              {provinces.slice(0, 10).map((province) => (
                <li key={province.province_code} data-flip-key={province.province_code} className="border-b border-[var(--v2-border)]">
                  <Link
                    href={`${href({ province: province.province_code })}#infrastructure`}
                    className="flex min-h-16 items-center gap-5 py-3 text-[var(--v2-ink)] no-underline hover:text-[var(--accent)]"
                  >
                    <span className="aw-num w-7 shrink-0 text-sm text-[var(--v2-muted)]">
                      {String(province.rank).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {provinceLabel(province.province_name, locale)}
                    </span>
                    <span className="aw-num hidden text-sm text-[var(--v2-muted)] sm:inline">
                      <AnimatedNumber value={province.views} format="compact" locale={locale} />
                    </span>
                    <Segments value={province.views} max={maxViews} />
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </FlipList>
            {auth.tier === "guest" && (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-5 rounded-[24px] bg-[var(--v2-region-card)] px-6 py-8 md:px-10">
              <div>
                <p className="m-0 text-xs font-extrabold tracking-[0.14em] text-[var(--accent)]">
                  {t("v2.top10CtaEyebrow")}
                </p>
                <p className="mt-2 mb-0 text-2xl font-medium">{t("v2.top10CtaTitle")}</p>
                <p className="mt-1 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.top10CtaSub")}</p>
              </div>
              <LeadCtaButton source="network-v2-top10" label={t("v2.top10CtaButton")} />
            </div>
            )}
          </>
        ) : (
          <div className="mt-8">{empty}</div>
        )}
        <p className="mt-8 mb-0 flex flex-wrap items-center gap-2 text-sm text-[var(--v2-muted)]">
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t("v2.footnote")}
          <Link
            href={`/${locale}/network/explorer`}
            className="font-bold text-[var(--link)] no-underline hover:underline"
          >
            {t("overview.methodology")}
          </Link>
        </p>
      </Section>

      {/* CTA Banner — Figma 114:24372: banner photo, light scrim, two-tone headline */}
      <Section className="pb-14 md:pb-20">
        <Reveal><div className="relative flex min-h-[420px] flex-col justify-center overflow-hidden rounded-[24px] px-6 py-12 md:min-h-[520px] md:px-16">
          {/* eslint-disable-next-line @next/next/no-img-element -- Figma banner asset in public/ */}
          <img src="/assets/network-v2/cta-banner.jpg" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/85 via-45% to-transparent to-80%" />
          <h2 className="relative m-0 max-w-[789px] text-[34px] leading-[1.6] font-normal md:text-[56px]">
            {t("v2.ctaTitleA")}{" "}
            <span className="text-[var(--accent)]">{t("v2.ctaTitleB")}</span>
          </h2>
          <div className="relative mt-5">
            <LeadCtaButton source="network-v2-cta" label={t("v2.ctaLead")} />
          </div>
        </div></Reveal>
      </Section>
      </MotionScope>
    </main>
  );
}
