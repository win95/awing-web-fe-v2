import React from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowUpRight, Eye, Info, MousePointerClick, X } from "lucide-react";
import { Section } from "@/components/ui/Section";
import { LeadCtaButton } from "@/components/lead/v2/LeadDialogV2";
import { CopyLinkButton, DataPopover, PartnerPanel } from "./interactions";
import { DotMap, ProvincePicker, Segments, V2Empty, V2Pill, V2Tabs, V2Title } from "./parts";
import { AnimatedNumber, Crossfade, FlipList, MotionScope, Reveal, SlideIndicator } from "./motion";
import { BackgroundVideo } from "./BackgroundVideo";
import type { Locale } from "@/lib/i18n/config";
import { getPartnersTop, getPlacesByCategoryMien, getProvincesTop, getSnapshot } from "@/lib/network/server";
import { getAuthState } from "@/lib/auth/session";
import { getPartnerLogos, networkV2HeroImages, normalizeBrandName } from "@/lib/network/strapi";
import { BRAND_ASSETS } from "@/lib/brand-assets";
import { categoryImage, NETWORK_V2_ASSETS, REGION_ART } from "@/lib/network/assets";
import {
  aggregateCategories,
  aggregateRegions,
  applyFilterPatch,
  CATEGORY_GROUPS,
  categoryGroupOf,
  filterHref,
  formatBeDate,
  formatInt,
  formatPct,
  formatSignedPct,
  leadSource,
  parseNetworkFilter,
  parsePartnerId,
  provinceLabel,
  REGION_CODES,
  REGION_MIEN,
  SEQ_COLORS_V2,
  type NetworkFilter,
  type RegionCode,
} from "@/lib/network/shared";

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
  // Total filter: region/province/category/month (brand = legacy alias of
  // category). Province wins over region; guest month locks to current month.
  const rawFilter = parseNetworkFilter(query, { legacyBrand: true });
  // Local filters only (tran 2026-12-18): region scopes the Regions stage,
  // category scopes Brands, province scopes Map/Top10; KPI stays national
  // and no section propagates its filter to the others. Month is dropped.
  const filter: NetworkFilter = { ...rawFilter, month: null };
  const region = filter.region;
  const selectedCode = filter.province;
  const categoryParam = filter.category;
  const monthParam = filter.month;
  const [snapshot, regionSnapshot, provincesTop, partnersTop, places, partnerLogos] = await Promise.all([
    // KPI + stage numbers: national snapshot; region stage gets its own scoped one.
    getSnapshot(),
    region || selectedCode ? getSnapshot({ region, province: selectedCode }) : Promise.resolve(null),
    getProvincesTop(),
    getPartnersTop({ category: categoryParam }),
    getPlacesByCategoryMien(),
    getPartnerLogos(locale),
  ]);
  const stageSnapshot = regionSnapshot ?? snapshot;
  const heroImages = networkV2HeroImages();
  const partners = partnersTop?.partners ?? [];
  const provinces = provincesTop?.provinces ?? [];
  const byCode = new Map(provinces.map((p) => [p.province_code, p]));
  const totalViews = provinces.reduce((sum, p) => sum + p.views, 0);
  const selected = selectedCode ? byCode.get(selectedCode) : undefined;
  const partnerId = parsePartnerId(query.partner);

  const href = (
    patch: Partial<Record<"province" | "region" | "category" | "partner", string | null>>
  ) => {
    const { partner, ...filterPatch } = patch;
    return filterHref(
      `/${locale}/network`,
      applyFilterPatch(filter, filterPatch as Partial<NetworkFilter>),
      undefined,
      { partner: partner ?? null }
    );
  };
  // Explorer has its own global filter; Overview local filters never carry over.
  const explorerHref = (
    patch?: Partial<NetworkFilter>,
    extra?: Record<string, string | null | undefined>,
    hash?: string
  ) => filterHref(`/${locale}/network/explorer`, { region: null, province: null, category: null, month: null }, patch, extra, hash);
  // Clicking the selected province again deselects it (toggle).
  const provinceHref = (code: string) =>
    `${href({ province: code === selectedCode ? null : code })}#infrastructure`;

  const period = snapshot
    ? { from: formatBeDate(snapshot.from, locale), to: formatBeDate(snapshot.to, locale) }
    : provincesTop
      ? { from: formatBeDate(provincesTop.from, locale), to: formatBeDate(provincesTop.to, locale) }
      : null;
  const periodMonthRaw = (snapshot?.to ?? provincesTop?.to ?? "").slice(0, 7);
  const periodMonth = /^\d{4}-\d{2}$/.test(periodMonthRaw) ? periodMonthRaw : null;
  const regionLabel = (code: RegionCode) =>
    code === "Bac" ? t("common.north") : code === "Trung" ? t("common.central") : t("common.south");
  const monthLabel = (ym: string) => {
    const [y, m] = ym.split("-");
    return t("v2.monthOption", { month: Number(m), year: y });
  };
  const scopeLabel = selected
    ? provinceLabel(selected.province_name, locale)
    : selectedCode
      ? selectedCode
      : region
        ? regionLabel(region)
        : t("common.nationwide");
  const categoryGroupLabel = categoryGroupOf(categoryParam) ? t(`v2.categoryGroups.${categoryGroupOf(categoryParam)}`) : categoryParam;
  const categoryScopeLabel = categoryParam ? `${scopeLabel} · ${categoryGroupLabel}` : scopeLabel;
  const fullScopeLabel = monthParam
    ? `${categoryScopeLabel} · ${monthLabel(monthParam)}`
    : categoryScopeLabel;
  const empty = <V2Empty title={t("common.emptyTitle")} description={t("common.emptyDesc")} />;
  const periodNote = period ? (
    <span className="text-sm text-[var(--v2-muted)]">{t("v2.periodAvg", period)}</span>
  ) : null;

  const regions = aggregateRegions(provinces);
  const activeRegion = region ? regions.find((r) => r.code === region) : undefined;
  const selectedRegionCode: RegionCode | null =
    region ??
    (selected ? (REGION_CODES.find((c) => REGION_MIEN[c] === selected.mien) ?? null) : null);
  const sharePct =
    selected != null
      ? totalViews > 0
        ? (selected.views / totalViews) * 100
        : null
      : activeRegion && totalViews > 0
        ? activeRegion.sharePct
        : provinces.length > 0
          ? 100
          : null;
  const provincesCount = selected ? 1 : (activeRegion?.provinces ?? provinces.length);
  // Category pills come from the places distribution (province/month scoped,
  // region sliced), never from the already category-filtered partner list.
  const categoryData = places ? aggregateCategories(places.rows) : null;
  // Pills are the 6 Figma location groups in Figma order; BE expands the
  // group code to raw ACM categories when filtering partners/top.
  const scopedByRaw = new Map(
    (categoryData?.categories ?? []).map((cat) => [
      cat.category,
      region ? cat.byMien[region] : cat.places,
    ]),
  );
  const brandCategories = CATEGORY_GROUPS.filter((g) =>
    g.categories.some((c) => (scopedByRaw.get(c) ?? 0) > 0),
  ).map((g) => g.code as string);
  const deepLinkPartner = partnerId ? partners.find((x) => x.workspace_id === partnerId) : undefined;
  const activeBrand =
    categoryGroupOf(categoryParam) ??
    categoryGroupOf(deepLinkPartner?.business_category) ??
    brandCategories[0] ??
    null;
  const pillCategories =
    activeBrand && !brandCategories.includes(activeBrand)
      ? [activeBrand, ...brandCategories]
      : brandCategories;
  const activeBrandLabel = activeBrand ? t(`v2.categoryGroups.${activeBrand}`) : null;
  // Brand grid is BE-scoped to the active category (default pill included).
  const brandPartnersTop =
    activeBrand && activeBrand !== categoryParam
      ? await getPartnersTop({ category: activeBrand })
      : partnersTop;
  const brandPartners = brandPartnersTop?.partners ?? [];
  const brandGroupViews = brandPartners.reduce((sum, x) => sum + x.views, 0);
  // Real totals when BE sends them; top-list length is only a fallback.
  const partnersTotal = partnersTop?.total ?? partners.length;
  const totalInCategory = brandPartnersTop?.total_in_category ?? brandPartners.length;
  const top10 = region
    ? provinces.filter((x) => x.mien === REGION_MIEN[region]).slice(0, 10)
    : provinces.slice(0, 10);
  const top10Max = Math.max(0, ...top10.map((x) => x.views));
  const regionProvinceCount = region
    ? provinces.filter((x) => x.mien === REGION_MIEN[region]).length
    : provinces.length;

  const prevDiff = (current: number | null, prev: number | null) =>
    current != null && prev != null && prev > 0
      ? `${formatInt(prev, locale)} (${formatSignedPct(((current - prev) / prev) * 100, locale)})`
      : null;
  const kpis = snapshot
    ? [
        {
          label: t("v2.kpiReach"),
          value: snapshot.views,
          format: "compact" as const,
          suffix: "",
          definition: t("v2.click.kpiReachDef"),
          exact: formatInt(snapshot.views, locale),
          prev:
            snapshot.growth_pct != null
              ? formatSignedPct(snapshot.growth_pct, locale)
              : null,
          extra: null as string | null,
          detailHref: explorerHref(undefined, undefined, "#trend"),
          detailLabel: t("v2.click.kpiDetailTrend"),
        },
        {
          label: t("v2.kpiPlaces"),
          value: snapshot.places,
          format: "int" as const,
          suffix: "+",
          definition: t("v2.click.kpiPlacesDef"),
          exact: formatInt(snapshot.places, locale),
          prev: prevDiff(snapshot.places, snapshot.places_prev),
          extra: `${t("v2.click.provincesCovered")}: ${snapshot.provinces_covered}/${snapshot.provinces_total}`,
          detailHref: "#infrastructure",
          detailLabel: t("v2.click.kpiDetailMap"),
        },
        {
          label: t("v2.kpiPartners"),
          value: snapshot.partners,
          format: "int" as const,
          suffix: "+",
          definition: t("v2.click.kpiPartnersDef"),
          exact: snapshot.partners != null ? formatInt(snapshot.partners, locale) : "—",
          prev: prevDiff(snapshot.partners, snapshot.partners_prev),
          extra: null,
          detailHref: "#brands",
          detailLabel: t("v2.click.kpiDetailBrands"),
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
        <p className="mt-1 mb-0 text-sm font-bold text-[var(--accent)]">{fullScopeLabel}</p>
        {provinces.length > 0 || snapshot ? (
          <Reveal className="mt-8"><div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)_minmax(0,380px)]">
            <div className="flex min-w-0 flex-col items-start gap-5">
              <SlideIndicator className="flex flex-wrap gap-2">
                <V2Pill href={href({ region: null, province: null })} active={!region && !selectedCode}>
                  {t("common.nationwide")}
                </V2Pill>
                {(provinces.length > 0 ? regions : REGION_CODES.map((code) => ({ code }))).map((r) => (
                  <V2Pill key={r.code} href={href({ region: r.code, province: null })} active={region === r.code}>
                    {regionLabel(r.code)}
                  </V2Pill>
                ))}
              </SlideIndicator>
              <div className="flex flex-wrap items-center gap-4">
                <LeadCtaButton source={leadSource("network-v2-regions", { scope: fullScopeLabel, region: region ?? undefined, province: selectedCode ?? undefined, category: categoryParam, month: monthParam })} label={t("v2.regionsCta")} />
                <Link
                  href={explorerHref()}
                  className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[var(--accent)] no-underline hover:underline"
                >
                  {t("v2.explore")}
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
            <Link
              href={explorerHref()}
              aria-label={t("v2.click.regionCardAria", { region: scopeLabel })}
              className="group relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-[24px] bg-[var(--v2-region-card)] p-8 text-[var(--v2-ink)] no-underline transition-shadow hover:shadow-[inset_0_0_0_2px_var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <span className="absolute top-5 right-5 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--accent)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element -- decorative brand asset */}
              <img src={BRAND_ASSETS.symbol.color} alt="" aria-hidden="true" className="pointer-events-none absolute -right-10 -bottom-14 w-64 opacity-[0.08]" />
              <div>
                <p className="m-0 text-xl font-medium">
                  <Crossfade changeKey={scopeLabel}>{scopeLabel}</Crossfade>
                </p>
                <p className="aw-num mt-2 mb-0 text-[56px] leading-none font-medium text-[var(--accent)]">
                  {sharePct != null ? (
                    <AnimatedNumber value={sharePct} format="pct0" locale={locale} />
                  ) : (
                    "—"
                  )}
                </p>
                <div aria-hidden="true" className="mt-4 h-1.5 overflow-hidden rounded-full bg-[var(--v2-border)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-[560ms] ease-[cubic-bezier(0.2,0,0,1)]"
                    style={{ width: `${Math.min(100, Math.max(0, sharePct ?? 0))}%` }}
                  />
                </div>
                <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">
                  {t("v2.regionsShare")}
                  {categoryParam ? ` · ${categoryGroupLabel}` : ""}
                  {monthParam ? ` · ${monthLabel(monthParam)}` : ""}
                </p>
              </div>
              <div className="relative mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--v2-border)] pt-6">
                {[
                  { label: t("v2.reachCount"), value: stageSnapshot?.views ?? null, format: "compact" as const },
                  { label: t("overview.avgDay"), value: stageSnapshot ? stageSnapshot.views / 30 : null, format: "compact" as const },
                  { label: t("common.places"), value: stageSnapshot?.places ?? null, format: "int" as const },
                ].map((item, i) => (
                  <div key={item.label} className="min-w-0">
                    <p className="aw-num m-0 text-2xl font-medium break-words">
                      {item.value != null ? (
                        <AnimatedNumber value={item.value} format={item.format} locale={locale} delay={i * 40} />
                      ) : (
                        "—"
                      )}
                    </p>
                    <p className="mt-1 mb-0 text-sm text-[var(--v2-muted)]">{item.label}</p>
                  </div>
                ))}
                <div className="min-w-0">
                  <p className="aw-num m-0 text-2xl font-medium">
                    <AnimatedNumber value={provincesCount} locale={locale} delay={120} />/{provinces.length > 0 ? provinces.length : (stageSnapshot?.provinces_total ?? "—")}
                  </p>
                  <p className="mt-1 mb-0 text-sm text-[var(--v2-muted)]">{t("common.provinces")}</p>
                </div>
              </div>
            </Link>
            <div className="relative hidden min-h-[380px] overflow-hidden rounded-[24px] bg-[var(--v2-region-art)] lg:block">
              {selectedRegionCode ? (
                <div key={selectedRegionCode} className="aw-v2-crossfade absolute inset-0">
                  {/* eslint-disable-next-line @next/next/no-img-element -- decorative region art */}
                  <img src={NETWORK_V2_ASSETS.regionCardBg} alt="" className="absolute inset-0 h-full w-full scale-[1.08] object-cover" />
                  {/* eslint-disable-next-line @next/next/no-img-element -- decorative region art */}
                  <img src={REGION_ART[selectedRegionCode]} alt="" className="absolute inset-x-0 bottom-0 mx-auto h-[92%] w-auto max-w-full scale-[1.08] object-contain" />
                </div>
              ) : heroImages.regions ? (
                // eslint-disable-next-line @next/next/no-img-element -- config-supplied hero photo
                <img key={region ?? "all"} src={heroImages.regions} alt="" className="aw-v2-crossfade absolute inset-0 h-full w-full scale-[1.08] object-cover" />
              ) : (
              <DotMap
                provinces={provinces}
                locale={locale}
                highlightRegion={selectedRegionCode}
                hrefFor={provinceHref}
                islandLabels={{ HS: t("common.hoangSa"), TS: t("common.truongSa") }}
                ariaLabel={t("common.mapAria")}
                className="absolute inset-0 mx-auto h-full w-auto max-w-full p-6"
              />
              )}
            </div>
            {/* Mobile / tablet: the desktop panel is hidden, show globe (nationwide) or region art */}
            <div className="relative min-h-[320px] overflow-hidden rounded-[24px] bg-[var(--v2-region-art)] lg:hidden">
              {selectedRegionCode ? (
                <div key={selectedRegionCode} className="aw-v2-crossfade absolute inset-0">
                  {/* eslint-disable-next-line @next/next/no-img-element -- decorative region art */}
                  <img src={NETWORK_V2_ASSETS.regionCardBg} alt="" className="absolute inset-0 h-full w-full scale-[1.08] object-cover" />
                  {/* eslint-disable-next-line @next/next/no-img-element -- decorative region art */}
                  <img src={REGION_ART[selectedRegionCode]} alt="" className="absolute inset-x-0 bottom-0 mx-auto h-[92%] w-auto max-w-full scale-[1.08] object-contain" />
                </div>
              ) : (
                <picture>
                  <source media="(min-width: 640px)" srcSet={NETWORK_V2_ASSETS.globe.desktop} />
                  <img src={NETWORK_V2_ASSETS.globe.mobile} alt="" aria-hidden="true" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full bg-white object-contain" />
                </picture>
              )}
            </div>
          </div></Reveal>
        ) : (
          <div className="mt-8">{empty}</div>
        )}
      </Section>

      {/* KPI Section */}
      <Section id="kpi" className="scroll-mt-20 py-10 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <V2Title a={t("v2.kpiTitleA")} b={t("v2.kpiTitleB")} />
          {periodNote}
        </div>
        <p className="mt-2 mb-0 text-sm font-bold text-[var(--accent)]">{t("common.nationwide")}</p>
        {snapshot ? (
          <>
            <Reveal className="mt-10">
            <div className="grid grid-cols-1 border-t border-[var(--v2-border)] sm:grid-cols-3">
              {kpis.map((kpi, i) => (
                <DataPopover
                  key={kpi.label}
                  title={kpi.label}
                  closeLabel={t("v2.click.close")}
                  align={i >= 1 ? "right" : "left"}
                  wrapperClassName="group relative isolate min-w-0 overflow-hidden bg-[var(--surface)]"
                  triggerClassName="block h-full w-full p-6 text-left transition-colors duration-500 ease-[cubic-bezier(0.2,0,0,1)] hover:text-white focus-visible:text-white active:text-white md:p-8"
                  trigger={
                    <>
                      {/* Flat accent only as hover/focus/active effect (tran 2026-12-17: static red tile was a Figma error). */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -z-10 bg-[var(--accent)] opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.2,0,0,1)] group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 group-active:opacity-100"
                      />
                      <span className="flex items-center gap-1.5 text-sm text-[var(--v2-muted)] transition-colors duration-500 ease-[cubic-bezier(0.2,0,0,1)] group-hover:text-white/85 group-has-[:focus-visible]:text-white/85 group-active:text-white/85">
                        {kpi.label}
                        <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </span>
                      <span className="aw-num mt-4 block text-[30px] leading-none font-medium whitespace-nowrap sm:text-[44px]">
                        {kpi.value != null ? (
                          <AnimatedNumber value={kpi.value} format={kpi.format} locale={locale} suffix={kpi.suffix} duration={600} delay={i * 40} />
                        ) : (
                          "—"
                        )}
                      </span>
                    </>
                  }
                >
                  <h3 className="m-0 pr-10 text-lg font-bold text-[var(--v2-ink)]">{kpi.label}</h3>
                  <p className="mt-2 mb-0 text-sm leading-6 text-[var(--v2-muted)]">{kpi.definition}</p>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-[var(--v2-muted)]">{t("v2.click.exactValue")}</dt>
                      <dd className="aw-num m-0 font-bold text-[var(--v2-ink)]">{kpi.exact}</dd>
                    </div>
                    {period && (
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="text-[var(--v2-muted)]">{t("v2.click.period")}</dt>
                        <dd className="aw-num m-0 font-bold text-[var(--v2-ink)]">
                          {period.from} – {period.to}
                        </dd>
                      </div>
                    )}
                    {kpi.prev && (
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="text-[var(--v2-muted)]">
                          {t("v2.click.prevPeriod")} · {t("common.vsPrev")}
                        </dt>
                        <dd className="aw-num m-0 font-bold text-[var(--v2-ink)]">{kpi.prev}</dd>
                      </div>
                    )}
                    {kpi.extra && (
                      <p className="aw-num m-0 pt-1 font-bold text-[var(--v2-ink)]">{kpi.extra}</p>
                    )}
                  </dl>
                  <a
                    href={kpi.detailHref}
                    className="mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[var(--accent)] no-underline hover:underline"
                  >
                    {kpi.detailLabel}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </DataPopover>
              ))}
            </div>
            </Reveal>
            {auth.tier === "account" && (
              <p className="aw-num mt-4 mb-0 text-sm text-[var(--v2-muted)]">
                {t("v2.kpiAvgDayMinute", { perDay: formatInt(snapshot.per_day, locale), perMinute: formatInt(snapshot.per_minute, locale) })}
              </p>
            )}
            <div className="relative mt-6 flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-[24px] bg-[linear-gradient(90deg,#fdf6f5,#f8e9e8_55%,#f3d9d7)] px-6 py-7 md:px-10">
              {/* eslint-disable-next-line @next/next/no-img-element -- decorative symbol watermark */}
              <img src={BRAND_ASSETS.symbol.color} alt="" aria-hidden="true" className="pointer-events-none absolute -right-8 -bottom-16 w-56 opacity-[0.06]" />
              <div className="relative">
                <p className="m-0 text-xl font-medium">{t("v2.kpiCtaTitle")}</p>
                <p className="mt-1 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.kpiCtaSub")}</p>
              </div>
              <span className="relative"><LeadCtaButton source={leadSource("network-v2-kpi", { scope: fullScopeLabel, category: categoryParam, month: monthParam })} label={t("v2.kpiCtaLink")} variant="text" /></span>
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
          {partnersTotal > 0 && (
            <p className="m-0 flex items-baseline gap-2">
              <span className="aw-num text-[44px] leading-none font-medium md:text-[56px]"><AnimatedNumber value={partnersTotal} locale={locale} /></span>
              <span className="text-sm text-[var(--v2-muted)]">
                {t("v2.brandsCount", { groups: pillCategories.length })}
              </span>
            </p>
          )}
        </div>
        <p className="mt-2 mb-0 text-sm font-bold text-[var(--accent)]">{fullScopeLabel}</p>
        {pillCategories.length > 0 || brandPartners.length > 0 ? (
          <>
            <SlideIndicator className="mt-8 flex gap-2 overflow-x-auto pb-1">
              {pillCategories.map((category) => (
                <V2Pill
                  key={category}
                  href={`${href({ category: category === categoryParam ? null : category })}#brands`}
                  active={category === activeBrand}
                >
                  {t(`v2.categoryGroups.${category}`)}
                </V2Pill>
              ))}
            </SlideIndicator>
            {categoryParam && (
              <p className="mt-2 mb-0">
                <Link
                  href={`${href({ category: null })}#brands`}
                  className="inline-flex min-h-11 items-center text-sm font-bold text-[var(--accent)] no-underline hover:underline"
                >
                  {t("v2.click.clearCategory")}
                </Link>
              </p>
            )}
            {brandPartners.length > 0 ? (
            <>
            <div
              id="brands"
              className="relative mt-5 flex min-h-[320px] scroll-mt-24 flex-col justify-end overflow-hidden rounded-[24px] bg-gradient-to-br from-[#3a2320] via-[#6e2b24] to-[#a12721] p-6 text-white md:min-h-[420px] md:p-10"
            >
              {(categoryImage(activeBrand) ?? heroImages.brands) ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- category photo / config hero */}
                  <img key={activeBrand ?? "brands"} src={(categoryImage(activeBrand) ?? heroImages.brands) as string} alt="" aria-hidden="true" className="aw-v2-crossfade absolute inset-0 h-full w-full object-cover" />
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/10" />
                </>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- decorative brand asset
                <img src={BRAND_ASSETS.pattern.circle} alt="" aria-hidden="true" className="pointer-events-none absolute -top-24 -right-16 w-96 opacity-25" />
              )}
              <div className="relative flex flex-wrap items-end justify-between gap-4">
                <h3 className="m-0 text-[34px] leading-tight font-medium md:text-[52px]">
                  <Crossfade changeKey={activeBrand ?? ""}>{activeBrandLabel}</Crossfade>
                </h3>
                <p className="m-0 text-right">
                  <span className="aw-num block text-[48px] leading-none font-medium md:text-[64px]"><AnimatedNumber value={totalInCategory} locale={locale} /></span>
                  <span className="text-sm text-white/80">{t("v2.brandsInGroup")}</span>
                </p>
              </div>
            </div>
            <FlipList className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {brandPartners.slice(0, 10).map((partner, index) => {
                const logo = partnerLogos.get(normalizeBrandName(partner.workspace_name));
                return (
                  <PartnerPanel
                    key={partner.workspace_id}
                    dataFlipKey={partner.workspace_id}
                    name={partner.workspace_name}
                    subtitle={partner.business_category}
                    logoUrl={logo}
                    defaultOpen={partnerId === partner.workspace_id}
                    ariaLabel={t("v2.click.partnerAria", { name: partner.workspace_name })}
                    closeLabel={t("v2.click.close")}
                    copyHref={`${href({ category: categoryGroupOf(partner.business_category), partner: String(partner.workspace_id) })}#brands`}
                    copyLabel={t("v2.click.copyLink")}
                    copiedLabel={t("v2.click.copied")}
explorerHref={explorerHref()}
                    explorerLabel={t("overview.viewInExplorer")}
                    leadSource={leadSource("network-v2-brand", {
                      partner_id: partner.workspace_id,
                      partner: partner.workspace_name,
                      category: partner.business_category,
                      scope: fullScopeLabel,
                      month: monthParam,
                    })}
                    leadLabel={
                      partner.business_category
                        ? t("v2.click.partnerLeadCategory", { category: partner.business_category })
                        : t("v2.click.partnerLead")
                    }
                    stats={[
                      { label: t("common.reach"), value: formatInt(partner.views, locale) },
                      { label: t("common.places"), value: formatInt(partner.places, locale) },
                      { label: t("v2.click.rankInScope"), value: `#${partner.rank}` },
                      { label: t("v2.click.rankInGroup"), value: `#${index + 1}` },
                      {
                        label: t("v2.click.shareInGroup"),
                        value: brandGroupViews > 0 ? formatPct((partner.views / brandGroupViews) * 100, locale) : "—",
                      },
                      ...(partner.workspace_class
                        ? [{ label: t("v2.click.workspaceClass"), value: partner.workspace_class }]
                        : []),
                    ]}
                    triggerClassName="flex min-h-16 w-full items-center justify-center rounded-xl border border-[var(--v2-border)] bg-[var(--surface)] px-3 py-3 text-center transition-shadow hover:shadow-[inset_0_0_0_2px_var(--accent)]"
                    trigger={
                      logo ? (
                        // eslint-disable-next-line @next/next/no-img-element -- Strapi media logo, host from env
                        <img
                          src={logo}
                          alt={partner.workspace_name}
                          className="max-h-9 w-auto max-w-full object-contain"
                          loading="lazy"
                        />
                      ) : (
                        <span className="text-sm font-bold break-words">{partner.workspace_name}</span>
                      )
                    }
                  />
                );
              })}
            </FlipList>
            <p className="mt-6 mb-0">
              <Link
                href={explorerHref()}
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
              <div className="mt-6 rounded-[20px] bg-[var(--v2-region-card)] px-5 py-6">
                <p className="m-0 font-bold">{t("v2.click.partnersEmptyCategory")}</p>
                {categoryParam && (
                  <Link
                    href={`${href({ category: null })}#brands`}
                    className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-[var(--accent)] no-underline hover:underline"
                  >
                    {t("v2.click.clearCategory")}
                  </Link>
                )}
              </div>
            )}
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
        <p className="mt-3 mb-0 text-base text-[var(--v2-muted)]">{t("v2.mapSubtitle")}</p>
        {provinces.length > 0 ? (
          <Reveal className="mt-10"><div className="rounded-[24px] border border-[var(--v2-border)] p-6 md:p-10">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className="m-0 text-2xl font-medium">{t("v2.mapCount", { count: provinces.length })}</h3>
                <p className="mt-2 mb-0 flex items-center gap-2 text-sm text-[var(--v2-muted)]">
                  <MousePointerClick className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  {t("v2.mapHint")}
                </p>
              </div>
              <ProvincePicker
                label={selected ? provinceLabel(selected.province_name, locale) : t("v2.mapPick")}
                provinces={provinces}
                locale={locale}
                selectedCode={selected?.province_code ?? null}
                hrefFor={provinceHref}
              />
            </div>
            <div className="mt-2 grid items-start gap-8 lg:grid-cols-[minmax(0,499px)_minmax(0,1fr)]">
              <DotMap
                provinces={provinces}
                locale={locale}
                selectedCode={selected?.province_code ?? null}
                highlightRegion={selectedRegionCode}
                hrefFor={provinceHref}
                islandLabels={{ HS: t("common.hoangSa"), TS: t("common.truongSa") }}
                ariaLabel={t("common.mapAria")}
                className="mx-auto block h-auto w-full max-w-[499px]"
              />
              <div
                className={
                  selected
                    ? "relative overflow-hidden rounded-[24px] bg-[linear-gradient(135deg,#80172a,#a62934)] p-8 text-white lg:mt-16"
                    : "relative overflow-hidden rounded-[24px] border border-[var(--v2-border)] bg-[#f5f6f7] p-8 lg:mt-16"
                }
              >
                {!selected && (
                  // eslint-disable-next-line @next/next/no-img-element -- decorative symbol watermark
                  <img src={BRAND_ASSETS.symbol.color} alt="" aria-hidden="true" className="pointer-events-none absolute -right-10 -bottom-14 w-64 opacity-[0.06]" />
                )}
                {selected ? (
                  <div className="relative">
                    <div className="flex items-center gap-2">
                      <span className="aw-num rounded-full bg-white/15 px-3 py-1 text-xs font-bold tracking-wide text-white uppercase">
                        {t("overview.selectedRank", { rank: selected.rank })}
                      </span>
                      {periodMonth && (
                        <span className="aw-num rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/90">
                          {monthLabel(periodMonth)}
                        </span>
                      )}
                      <Link
                        href={`${href({ province: null })}#infrastructure`}
                        aria-label={t("overview.clearSelection")}
                        className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/80 no-underline transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        <X className="h-5 w-5" aria-hidden="true" />
                      </Link>
                    </div>
                    <h3 className="mt-4 mb-0 text-2xl font-medium">
                      <Crossfade changeKey={selected.province_code}>
                        {provinceLabel(selected.province_name, locale)}
                      </Crossfade>
                    </h3>
                    <p className="aw-num mt-3 mb-0 text-[56px] leading-none font-medium">
                      {totalViews > 0 ? (
                        <AnimatedNumber value={(selected.views / totalViews) * 100} format="pct1" locale={locale} />
                      ) : (
                        "—"
                      )}
                    </p>
                    <p className="mt-2 mb-0 text-sm text-white/80">{t("v2.mapShareNational")}</p>
                    <p className="aw-num mt-4 mb-0 text-sm text-white/90">
                      <AnimatedNumber value={selected.views} format="compact" locale={locale} />{" "}
                      <span className="lowercase">{t("v2.reachCount")}</span>
                      {" · "}
                      <AnimatedNumber value={selected.places} locale={locale} />{" "}
                      <span className="lowercase">{t("common.places")}</span>
                      {selected.top_categories && selected.top_categories.length > 0
                        ? ` · ${selected.top_categories[0]}`
                        : ""}
                    </p>
                    <div aria-hidden="true" className="mt-6 border-t border-white/20" />
                    <div className="mt-6 grid grid-cols-2 gap-4">
                      {[
                        { label: t("overview.avgDay"), value: selected.views / 30 },
                        {
                          label: t("v2.reachPerPlace"),
                          value: selected.places > 0 ? selected.views / selected.places : null,
                        },
                      ].map((item, i) => (
                        <div key={item.label} className="min-w-0">
                          <p className="aw-num m-0 text-xl font-medium break-words">
                            {item.value != null ? (
                              <AnimatedNumber value={item.value} format="compact" locale={locale} delay={i * 40} />
                            ) : (
                              "—"
                            )}
                          </p>
                          <p className="mt-1 mb-0 text-sm text-white/75">{item.label}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2">
                      <Link
                        href={explorerHref({ province: selected.province_code })}
                        className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-white no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        {t("v2.mapExploreProvince", { province: provinceLabel(selected.province_name, locale) })}
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <CopyLinkButton
                        href={`${href({ province: selected.province_code })}#infrastructure`}
                        label={t("v2.click.copyLink")}
                        copiedLabel={t("v2.click.copied")}
                        className="text-white focus-visible:outline-white"
                      />
                    </div>
                    <div className="mt-3">
                      <LeadCtaButton
                        variant="light"
                        source={leadSource("network-v2-province", {
                          province_code: selected.province_code,
                          province: provinceLabel(selected.province_name, locale),
                          region: selected.mien,
                          category: categoryParam,
                          month: monthParam,
                        })}
                        label={t("v2.click.provinceLead", {
                          province: provinceLabel(selected.province_name, locale),
                        })}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    {period && (
                      <p className="m-0 text-xs text-[var(--v2-muted)]">{t("v2.periodAvg", period)}</p>
                    )}
                    <h3 className="mt-2 mb-0 text-2xl font-medium">
                      <Crossfade changeKey={selectedCode ?? "all"}>
                        {selectedCode ? scopeLabel : t("v2.mapNationwide")}
                      </Crossfade>
                    </h3>
                    <p className="aw-num mt-3 mb-0 text-[56px] leading-none font-medium text-[var(--accent)]">
                      {totalViews > 0 ? (
                        <AnimatedNumber value={100} format="pct0" locale={locale} />
                      ) : (
                        "—"
                      )}
                    </p>
                    <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.mapCoverage")}</p>
                    {selectedCode ? (
                      <div className="mt-4">
                        <p className="m-0 font-bold">{t("common.emptyTitle")}</p>
                        <p className="mt-1 mb-0 text-sm text-[var(--v2-muted)]">{t("common.emptyDesc")}</p>
                      </div>
                    ) : (
                      <p className="mt-4 mb-0 max-w-md text-[15px] leading-6 text-[var(--v2-muted)]">
                        {t("v2.mapDesc")}
                      </p>
                    )}
                    <div className="mt-7">
                      <Link
                        href={explorerHref()}
                        className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-[var(--v2-ink)] no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                      >
                        {t("v2.mapExploreAll")}
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                )}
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
        <p className="mt-2 mb-0 text-sm font-bold text-[var(--accent)]">
          {fullScopeLabel}
          {region ? ` · ${t("v2.rankInRegionNote")}` : ""}
        </p>
        {top10.length > 0 ? (
          <>
            <FlipList as="ol" className="mt-10 grid list-none gap-x-14 p-0 md:grid-cols-2">
              {top10.map((province, index) => (
                <li key={province.province_code} data-flip-key={province.province_code} className="flex min-w-0 items-center gap-1 border-b border-[var(--v2-border)]">
                  <Link
                    href={`${href({ province: province.province_code })}#infrastructure`}
                    className="flex min-h-16 min-w-0 flex-1 items-center gap-4 py-3 text-[var(--v2-ink)] no-underline hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:gap-5"
                  >
                    <span className="aw-num w-7 shrink-0 text-sm text-[var(--v2-muted)]">
                      {String(region ? index + 1 : province.rank).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {provinceLabel(province.province_name, locale)}
                    </span>
                    <span className="aw-num hidden text-sm text-[var(--v2-muted)] sm:inline">
                      <AnimatedNumber value={province.views} format="compact" locale={locale} />
                    </span>
                    <Segments value={province.views} max={top10Max} rank={index + 1} />
                  </Link>
                  <DataPopover
                    title={provinceLabel(province.province_name, locale)}
                    closeLabel={t("v2.click.close")}
                    align="right"
                    ariaLabel={t("v2.click.top10Quick", {
                      province: provinceLabel(province.province_name, locale),
                    })}
                    triggerClassName="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--v2-muted)] hover:bg-[var(--v2-region-card)] hover:text-[var(--accent)]"
                    trigger={<Eye className="h-5 w-5" aria-hidden="true" />}
                  >
                    <h3 className="m-0 pr-10 text-lg font-bold text-[var(--v2-ink)]">
                      {provinceLabel(province.province_name, locale)}
                    </h3>
                    <p className="aw-num mt-1 mb-0 text-sm font-bold text-[var(--accent)]">
                      {region
                        ? t("v2.click.rankInRegion", { rank: index + 1, total: regionProvinceCount })
                        : t("v2.click.provinceRankScoped", { rank: province.rank, total: provinces.length })}
                    </p>
                    <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
                      {[
                        { label: t("common.reach"), value: formatInt(province.views, locale) },
                        { label: t("common.places"), value: formatInt(province.places, locale) },
                        { label: t("common.partners"), value: formatInt(province.partners, locale) },
                      ].map((item) => (
                        <div key={item.label} className="min-w-0">
                          <dd className="aw-num m-0 font-bold break-words text-[var(--v2-ink)]">{item.value}</dd>
                          <dt className="mt-0.5 text-xs text-[var(--v2-muted)]">{item.label}</dt>
                        </div>
                      ))}
                    </dl>
                    <div className="mt-4 flex flex-wrap items-center gap-x-4">
                      <Link
                        href={explorerHref({ province: province.province_code })}
                        className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[var(--accent)] no-underline hover:underline"
                      >
                        {t("v2.mapExploreProvince", {
                          province: provinceLabel(province.province_name, locale),
                        })}
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <CopyLinkButton
                        href={`${href({ province: province.province_code })}#infrastructure`}
                        label={t("v2.click.copyLink")}
                        copiedLabel={t("v2.click.copied")}
                      />
                    </div>
                  </DataPopover>
                  <Link
                    href={explorerHref({ province: province.province_code })}
                    aria-label={t("v2.mapExploreProvince", {
                      province: provinceLabel(province.province_name, locale),
                    })}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--accent)] no-underline hover:bg-[var(--v2-region-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  >
                    <ArrowUpRight className="h-6 w-6" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </FlipList>
            {auth.tier === "guest" && (
            <div className="relative mt-8 flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-[24px] bg-[linear-gradient(90deg,#fdf6f5,#f8e9e8_55%,#f3d9d7)] px-6 py-8 md:px-10">
              {/* eslint-disable-next-line @next/next/no-img-element -- decorative symbol watermark */}
              <img src={BRAND_ASSETS.symbol.color} alt="" aria-hidden="true" className="pointer-events-none absolute -right-8 -bottom-16 w-56 opacity-[0.06]" />
              <div className="relative">
                <p className="m-0 text-xs font-extrabold tracking-[0.14em] text-[var(--accent)]">
                  {t("v2.top10CtaEyebrow")}
                </p>
                <p className="mt-2 mb-0 text-2xl font-medium">{t("v2.top10CtaTitle")}</p>
                <p className="mt-1 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.top10CtaSub")}</p>
              </div>
              <span className="relative"><LeadCtaButton source={leadSource("network-v2-top10", { scope: fullScopeLabel, category: categoryParam, month: monthParam })} label={t("v2.top10CtaButton")} /></span>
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
            href={explorerHref()}
            className="font-bold text-[var(--link)] no-underline hover:underline"
          >
            {t("overview.methodology")}
          </Link>
        </p>
      </Section>

      {/* CTA Banner — full-width video, light scrim, text in aw-container */}
      <Reveal>
        <section className="relative isolate overflow-hidden">
          <BackgroundVideo
            src={NETWORK_V2_ASSETS.video.explorerBackground.src}
            poster={NETWORK_V2_ASSETS.video.explorerBackground.poster}
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/85 via-45% to-transparent to-80%" />
          <div className="aw-container relative flex min-h-[420px] flex-col justify-center py-12 md:min-h-[520px]">
            <h2 className="m-0 max-w-[789px] text-[34px] leading-[1.6] font-normal md:text-[56px]">
              {t("v2.ctaTitleA")}{" "}
              <span className="text-[var(--accent)]">{t("v2.ctaTitleB")}</span>
            </h2>
            <div className="mt-5">
              <LeadCtaButton source={leadSource("network-v2-cta", { scope: fullScopeLabel, category: categoryParam, month: monthParam })} label={t("v2.ctaLead")} />
            </div>
          </div>
        </section>
      </Reveal>
      </MotionScope>
    </main>
  );
}
