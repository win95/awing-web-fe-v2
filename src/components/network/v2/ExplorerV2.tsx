import React from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/Section";
import { Logo } from "@/components/brand/Logo";
import { LeadCtaButton } from "@/components/lead/v2/LeadDialogV2";
import { CopyLinkButton, DataPopover, PopoverLeadButton } from "./interactions";
import { V2Empty, V2Pill, V2Tabs } from "./parts";
import { BackgroundVideo } from "./BackgroundVideo";
import { categoryImage, NETWORK_V2_ASSETS } from "@/lib/network/assets";
import { AnimatedNumber, Crossfade, FlipList, MotionScope, Reveal, SlideIndicator, TrendBars, TrendLine, TrendTimeline } from "./motion";
import type { Locale } from "@/lib/i18n/config";
import {
  getPlacesByCategoryMien,
  getProvincesTop,
  getTimeseries,
} from "@/lib/network/server";
import {
  aggregateCategories,
  CATEGORY_GROUPS,
  applyFilterPatch,
  filterHref,
  formatBeDate,
  formatBeDateShort,
  formatInt,
  formatPct,
  formatSignedPct,
  leadSource,
  parseNetworkFilter,
  parsePeriod,
  provinceLabel,
  seqColorV2,
  seqTextColorV2,
  weekendLiftPct,
  REGION_CODES,
  REGION_MIEN,
  type NetworkFilter,
  parseTimeframe,
  timeframeWindow,
  type RegionCode,
} from "@/lib/network/shared";
import { cn } from "@/lib/utils";
import { ArrowUpRight, Bookmark, ChevronDown, Info, Lock, MapPin, Pin, Share2 } from "lucide-react";
import { getAuthState } from "@/lib/auth/session";

// Explorer v2 follows Figma frame 161:45766 (Khám phá v2): hero, toolbar,
// summary+trend, category, partners, region matrix, CTA band. No province
// table, CSV or methodology in the design (v1 keeps them).
type Granularity = "day" | "week" | "month" | "minute";

export async function NetworkExplorerV2({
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
  const isAccount = auth.tier === "account";
  // Global filter only (tran 2026-12-18): region/province + large timeframe
  // 3/6/12 months apply to the whole page. Category is NOT a filter anymore.
  const filter = { ...parseNetworkFilter(query), category: null, month: null };
  const region = filter.region;
  const provinceCode = filter.province;
  const timeframe = parseTimeframe(query.tf, isAccount);
  const window = timeframeWindow(timeframe);
  // Granularity rules: guest month only (3 cols); account day only in 3mo frame.
  const requestedG = query.g === "week" || query.g === "day" ? query.g : "month";
  const granularity: Granularity = !isAccount
    ? "month"
    : requestedG === "day" && timeframe !== 3
      ? "month"
      : requestedG;
  const monthLabel = (ym: string) => {
    const [y, m] = ym.split("-");
    return t("v2.monthOption", { month: Number(m), year: y });
  };
  const timeframeLabel = t("v2.tfMonths", { months: timeframe });

  const effFilter: NetworkFilter = filter;
  const [provincesTop, timeseries, places, placesMatrix] = await Promise.all([
    getProvincesTop(),
    getTimeseries(granularity, effFilter, window),
    getPlacesByCategoryMien({ province: provinceCode }),
    provinceCode ? getPlacesByCategoryMien() : Promise.resolve(null),
  ]);

  const provinces = provincesTop?.provinces ?? [];
  const selectedProvince = provinceCode
    ? provinces.find((p) => p.province_code === provinceCode)
    : undefined;
  const regionLabel = (code: RegionCode) =>
    code === "Bac" ? t("common.north") : code === "Trung" ? t("common.central") : t("common.south");
  const scopeLabel = selectedProvince
    ? provinceLabel(selectedProvince.province_name, locale)
    : region
      ? regionLabel(region)
      : t("common.nationwide");
  const categoryScopeLabel = scopeLabel;
  const fullScopeLabel = `${scopeLabel} · ${timeframeLabel}`;
  const empty = <V2Empty title={t("common.emptyTitle")} description={t("common.emptyDesc")} />;

  const periodParam = parsePeriod(query.period);

  const href = (
    patch: Partial<Record<"region" | "province" | "g" | "tf" | "period" | "mv", string | null>>
  ) => {
    const { g, tf, period, mv, ...filterPatch } = patch;
    const next = applyFilterPatch(effFilter, filterPatch as Partial<NetworkFilter>);
    const nextTf = tf === undefined ? timeframe : Number(tf);
    const nextG = g === undefined ? granularity : g;
    return filterHref(`/${locale}/network/explorer`, next, undefined, {
      tf: nextTf && nextTf !== 3 ? String(nextTf) : null,
      g: nextG && nextG !== "month" ? nextG : null,
      period: period === undefined ? periodParam : period,
      mv: mv === undefined ? (query.mv === "count" ? "count" : null) : mv,
    });
  };

  // BE returns scoped, zero-filled buckets; no FE month-slice.
  const points = timeseries?.points ?? [];
  // Guest (tran 2026-12-18): 2 real recent months + 1 blurred illustrative
  // older column with no data behind it; summary counts real months only.
  const displayPoints = isAccount ? points : points.slice(-2);
  const prevMonthPeriod = (period: string) => {
    const [y, m] = period.slice(0, 7).split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 2, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  };
  const blurredPeriod = !isAccount && points.length > 0
    ? points.length >= 3
      ? points[points.length - 3].period
      : prevMonthPeriod(points[0].period)
    : null;
  const chartPoints = displayPoints.map((point) => ({ period: point.period, value: point.value }));
  const chartMax = Math.max(0, ...chartPoints.map((p) => p.value));
  const peak = chartPoints.reduce<(typeof chartPoints)[number] | null>(
    (best, point) => (best == null || point.value > best.value ? point : best),
    null
  );
  const lift = isAccount && granularity === "day" ? weekendLiftPct(points) : null;
  const totalReach = displayPoints.reduce((sum, point) => sum + point.value, 0);
  const avgPerMonth = isAccount
    ? timeframe > 0
      ? totalReach / timeframe
      : 0
    : displayPoints.length > 0
      ? totalReach / displayPoints.length
      : 0;
  const periodLabel = (period: string) =>
    granularity === "month" ? period : formatBeDateShort(period);

  const categoryData = places ? aggregateCategories(places.rows) : null;
  // Category cards are the 6 Figma location groups (like the matrix),
  // aggregated from raw ACM categories; share denominator is the 6-group sum.
  const scopedCategories = CATEGORY_GROUPS.map((group) => {
    const byMien = { Bac: 0, Trung: 0, Nam: 0 } as Record<RegionCode, number>;
    for (const raw of categoryData?.categories ?? []) {
      if ((group.categories as readonly string[]).includes(raw.category)) {
        for (const code of REGION_CODES) byMien[code] += raw.byMien[code];
      }
    }
    const groupPlaces = byMien.Bac + byMien.Trung + byMien.Nam;
    return { code: group.code, byMien, places: groupPlaces, scoped: region ? byMien[region] : groupPlaces };
  }).sort((a, b) => b.scoped - a.scoped);
  const classifiedScoped = scopedCategories.reduce((sum, cat) => sum + cat.scoped, 0);
  const groupedRawCategories = new Set<string>(CATEGORY_GROUPS.flatMap((group) => [...group.categories]));
  const unclassifiedScoped = places
    ? places.rows
        .filter(
          (row) =>
            row.mien &&
            (!region || row.mien === REGION_MIEN[region]) &&
            !(row.business_category && groupedRawCategories.has(row.business_category))
        )
        .reduce((sum, row) => sum + row.places, 0)
    : 0;
  const matrixData = placesMatrix ?? places;
  // Matrix rows are the 6 Figma location groups (image order), aggregated
  // from raw ACM categories; toggle share % vs absolute place count.
  const matrixView = query.mv === "count" ? "count" : "share";
  const matrixRaw = matrixData ? aggregateCategories(matrixData.rows).categories : [];
  const matrixOrder = ["supermarket", "cafe-restaurant", "convenience", "mall-entertainment", "healthcare", "transport"];
  const matrixCategories = matrixOrder
    .map((code) => CATEGORY_GROUPS.find((g) => g.code === code))
    .filter((g): g is (typeof CATEGORY_GROUPS)[number] => Boolean(g))
    .map((group) => {
      const byMien = { Bac: 0, Trung: 0, Nam: 0 } as Record<RegionCode, number>;
      for (const raw of matrixRaw) {
        if ((group.categories as readonly string[]).includes(raw.category)) {
          for (const code of REGION_CODES) byMien[code] += raw.byMien[code];
        }
      }
      return { code: group.code, byMien, places: byMien.Bac + byMien.Trung + byMien.Nam };
    })
;
  const matrixHasData = matrixCategories.some((cat) => cat.places > 0);
  const matrixColTotal = (code: RegionCode) =>
    matrixCategories.reduce((sum, cat) => sum + cat.byMien[code], 0);
  const matrixShare = (cat: (typeof matrixCategories)[number], code: RegionCode) =>
    matrixColTotal(code) > 0 ? (cat.byMien[code] / matrixColTotal(code)) * 100 : 0;
  const matrixMaxCount = Math.max(0, ...matrixCategories.flatMap((cat) => REGION_CODES.map((c) => cat.byMien[c])));

  const pinnedPoint = periodParam
    ? (displayPoints.find((point) => point.period === periodParam) ?? null)
    : null;
  const canDrillPinned = isAccount && granularity === "month" && pinnedPoint != null;

  const heading2 = (a: string, b: string) => (
    <h2 className="m-0 text-[32px] leading-tight font-medium tracking-tight md:text-[44px]">
      {a} <span className="text-[var(--accent)]">{b}</span>
    </h2>
  );

  return (
    <main id="main-content" data-product="network" data-version="v2" className="flex flex-1 flex-col bg-[var(--surface)]">
      <V2Tabs locale={locale} active="explorer" overviewLabel={t("v2.tabsOverview")} explorerLabel={t("v2.tabsExplore")} />
      <MotionScope>

      {/* Explore Hero (Figma 161:45769, 380px) */}
      <section className="relative isolate overflow-hidden bg-[#0b0d14] text-white">
        <BackgroundVideo
          src={NETWORK_V2_ASSETS.video.heroExplore.src}
          poster={NETWORK_V2_ASSETS.video.heroExplore.poster}
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 via-55% to-black/20" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/25" />
        <div className="aw-container relative flex min-h-[300px] flex-col justify-center py-14 md:min-h-[380px]">
          <h1 className="m-0 max-w-3xl text-[40px] leading-[1.12] font-medium tracking-tight text-white md:text-[56px]">
            {t("v2.exHeroA")}<br />{t("v2.exHeroB")}
          </h1>
          <p className="mt-4 mb-0 max-w-2xl text-base text-white/85">{t("v2.exSub")}</p>
        </div>
      </section>

      {/* Sticky filter bar: region -> province -> time (User flow 02) */}
      <div className="sticky top-[112px] z-30 xl:top-[128px] border-b border-[var(--v2-border)] bg-[var(--surface)]/95 backdrop-blur xl:top-[72px]">
        <div className="aw-container flex flex-wrap items-center gap-x-5 gap-y-2 py-3">
          <SlideIndicator className="order-3 flex w-full min-w-0 gap-2 overflow-x-auto pb-1 sm:order-none sm:w-auto sm:flex-1">
            <V2Pill href={href({ region: null, province: null })} active={!region && !selectedProvince}>
              {t("common.nationwide")}
            </V2Pill>
            {REGION_CODES.map((code) => (
              <V2Pill key={code} href={href({ region: code, province: null })} active={region === code && !selectedProvince}>
                {regionLabel(code)}
              </V2Pill>
            ))}
          </SlideIndicator>
          <details className="relative order-4 sm:order-none">
            <summary className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-full border border-[var(--v2-control-border)] px-4 text-sm font-medium whitespace-nowrap [&::-webkit-details-marker]:hidden">
              <MapPin className="h-4 w-4 text-[var(--v2-muted)]" aria-hidden="true" />
              {selectedProvince ? provinceLabel(selectedProvince.province_name, locale) : t("v2.allProvinces")}
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </summary>
            <div className="absolute right-0 z-40 mt-2 max-h-80 w-64 overflow-y-auto rounded-[16px] border border-[var(--v2-border)] bg-[var(--surface)] p-2 shadow-xl">
              <a href={href({ province: null })} className="block rounded-lg px-3 py-2.5 text-sm text-[var(--v2-ink)] no-underline hover:bg-[var(--v2-region-card)]">{t("v2.allProvinces")}</a>
              {provinces.map((prov) => (
                <a key={prov.province_code} href={href({ province: prov.province_code, region: null })} className={cn("block rounded-lg px-3 py-2.5 text-sm no-underline hover:bg-[var(--v2-region-card)]", prov.province_code === provinceCode ? "font-bold text-[var(--accent)]" : "text-[var(--v2-ink)]")}>{provinceLabel(prov.province_name, locale)}</a>
              ))}
            </div>
          </details>
          <div className="order-5 flex items-center gap-1 rounded-full border border-[var(--v2-control-border)] p-1 sm:order-none" role="group" aria-label={t("v2.timeframe")}>
            {([3, 6, 12] as const).map((months) => {
              const locked = !isAccount && months !== 3;
              return locked ? (
                <span key={months} aria-disabled="true" className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-sm whitespace-nowrap text-[var(--v2-muted)]">
                  {t("v2.tfMonths", { months })}<Lock className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              ) : (
                <a key={months} href={href({ tf: String(months), period: null })} aria-current={timeframe === months ? "true" : undefined} className={cn("inline-flex h-9 items-center rounded-full px-3 text-sm whitespace-nowrap no-underline", timeframe === months ? "bg-[var(--accent)] font-bold text-white" : "text-[var(--v2-ink)] hover:bg-[var(--v2-region-card)]")}>
                  {t("v2.tfMonths", { months })}
                </a>
              );
            })}
          </div>
        </div>
      </div>

      <Section className="pb-14 md:pb-20">

        {/* Reach over time */}
        <Reveal className="mt-12"><div id="trend" className="scroll-mt-40">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--v2-border)] pb-4">
            <p className="m-0 text-lg font-medium"><Crossfade changeKey={scopeLabel}>{t("v2.exScopeLine", { scope: categoryScopeLabel })}</Crossfade></p>
            <span className="flex gap-2" aria-hidden="true">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--v2-border)]"><Share2 className="h-4 w-4" /></span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--v2-border)]"><Bookmark className="h-4 w-4" /></span>
            </span>
          </div>
          <div className="mt-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              {heading2(t("v2.exTrendA"), t("v2.exTrendB"))}
              {timeseries && (
                <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">
                  {t("explorer.reachSub", {
                    from: formatBeDate(timeseries.from, locale),
                    to: formatBeDate(timeseries.to, locale),
                    scope: fullScopeLabel,
                  })}
                </p>
              )}
            </div>
          </div>

          {points.length > 0 ? (
            <>
              <div className="mt-8 rounded-[24px] border border-[var(--v2-control-border)] bg-[#f7f7f7] p-5 md:p-8">
              <div className="grid grid-cols-2 md:grid-cols-3">
                <DataPopover
                  title={t("v2.exTotalReach")}
                  closeLabel={t("v2.click.close")}
                  wrapperClassName="min-w-0"
                  triggerClassName="block h-full w-full p-5 text-left transition-shadow hover:shadow-[inset_0_0_0_2px_var(--accent)] md:p-7"
                  trigger={
                    <>
                      <span className="flex items-center gap-1.5 text-sm text-[var(--v2-muted)]">
                        {`${t("v2.exTotalReach")} · ${scopeLabel}`}
                        <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </span>
                      <span className="aw-num mt-2 block text-[28px] leading-none font-medium break-words text-[var(--accent)] md:text-[44px]">
                        <AnimatedNumber value={totalReach} locale={locale} duration={600} />
                      </span>
                    </>
                  }
                >
                  <h3 className="m-0 pr-10 text-lg font-bold text-[var(--v2-ink)]">{t("v2.exTotalReach")}</h3>
                  <p className="mt-2 mb-0 text-sm leading-6 text-[var(--v2-muted)]">{t("v2.click.summaryTotalDef")}</p>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-[var(--v2-muted)]">{t("v2.click.exactValue")}</dt>
                      <dd className="aw-num m-0 font-bold text-[var(--v2-ink)]">{formatInt(totalReach, locale)}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-[var(--v2-muted)]">{t("v2.click.period")}</dt>
                      <dd className="aw-num m-0 font-bold text-[var(--v2-ink)]">
                        {formatBeDate(window.from, locale)} – {formatBeDate(window.to, locale)}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-3 mb-0 text-sm font-bold text-[var(--v2-ink)]">
                    {t("v2.click.summaryScope", { scope: fullScopeLabel })}
                  </p>
                </DataPopover>
                <DataPopover
                  title={t("v2.exAvgPerMonth")}
                  closeLabel={t("v2.click.close")}
                  wrapperClassName="min-w-0"
                  triggerClassName="block h-full w-full p-5 text-left transition-shadow hover:shadow-[inset_0_0_0_2px_var(--accent)] md:p-7"
                  trigger={
                    <>
                      <span className="flex items-center gap-1.5 text-sm text-[var(--v2-muted)]">
                        {`${t("v2.exAvgPerMonth")} · ${scopeLabel}`}
                        <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </span>
                      <span className="aw-num mt-2 block text-[28px] leading-none font-medium break-words md:text-[36px]">
                        <AnimatedNumber value={avgPerMonth} locale={locale} duration={600} delay={40} />
                      </span>
                    </>
                  }
                >
                  <h3 className="m-0 pr-10 text-lg font-bold text-[var(--v2-ink)]">{t("v2.exAvgPerMonth")}</h3>
                  <p className="mt-2 mb-0 text-sm leading-6 text-[var(--v2-muted)]">
                    {t("v2.click.summaryAvgGuestDef")}
                  </p>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-[var(--v2-muted)]">{t("v2.click.exactValue")}</dt>
                      <dd className="aw-num m-0 font-bold text-[var(--v2-ink)]">
                        {formatInt(avgPerMonth, locale)}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-[var(--v2-muted)]">{t("v2.click.period")}</dt>
                      <dd className="aw-num m-0 font-bold text-[var(--v2-ink)]">
                        {formatBeDate(window.from, locale)} – {formatBeDate(window.to, locale)}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-3 mb-0 text-sm font-bold text-[var(--v2-ink)]">
                    {t("v2.click.summaryScope", { scope: fullScopeLabel })}
                  </p>
                </DataPopover>
                <div className="min-w-0">
                  {peak ? (
                    <Link
                      href={`${href({ period: peak.period })}#trend`}
                      aria-label={t("v2.click.peakPin")}
                      className="block h-full p-5 text-[var(--v2-ink)] no-underline transition-shadow hover:shadow-[inset_0_0_0_2px_var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] md:p-7"
                    >
                      <span className="flex flex-wrap items-center gap-1.5 text-sm break-words text-[var(--v2-muted)]">
                        {`${t("v2.exPeak")} · ${categoryScopeLabel}`}
                        <Pin className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                      </span>
                      <span className="aw-num mt-2 block text-[28px] leading-none font-medium break-words md:text-[36px]">
                        <AnimatedNumber value={peak.value} locale={locale} duration={600} delay={80} />
                        <span className="text-base text-[var(--v2-muted)]"> · {periodLabel(peak.period)}</span>
                      </span>
                    </Link>
                  ) : (
                    <div className="p-5 md:p-7">
                      <p className="m-0 text-sm text-[var(--v2-muted)]">{`${t("v2.exPeak")} · ${categoryScopeLabel}`}</p>
                      <p className="aw-num mt-2 mb-0 text-[28px] leading-none font-medium md:text-[36px]">—</p>
                    </div>
                  )}
                </div>
              </div>
              {pinnedPoint ? (
                <div className="aw-v2-pop mt-6 rounded-[20px] border-2 border-[var(--accent)] bg-[var(--v2-region-card)] px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="m-0 flex items-center gap-2 text-sm font-bold text-[var(--accent)]">
                        <Pin className="h-4 w-4" aria-hidden="true" />
                        {t("v2.click.trendDetail", { period: periodLabel(pinnedPoint.period) })}
                        {` · ${categoryScopeLabel}`}
                      </p>
                      <p className="aw-num mt-2 mb-0 text-[32px] leading-none font-medium">
                        {formatInt(pinnedPoint.value, locale)}
                        <span className="ml-2 text-sm text-[var(--v2-muted)]">{t("common.reach")}</span>
                      </p>
                      <p className="aw-num mt-2 mb-0 text-sm text-[var(--v2-muted)]">
                        {pinnedPoint.prev_value != null && (
                          <>
                            {t("v2.click.trendPrev")}: {formatInt(pinnedPoint.prev_value, locale)}
                          </>
                        )}
                        {pinnedPoint.diff_pct != null && (
                          <>
                            {" · "}
                            {t("v2.click.trendDiff")}:{" "}
                            <span className="font-bold text-[var(--v2-ink)]">
                              {formatSignedPct(pinnedPoint.diff_pct, locale)}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4">
                      {canDrillPinned && (
                        <Link
                          href={`${href({ g: "week", period: null })}#trend`}
                          className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[var(--accent)] no-underline hover:underline"
                        >
                          {t("v2.click.trendDrill")}
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      )}
                      <CopyLinkButton
                        href={`${href({ period: pinnedPoint.period })}#trend`}
                        label={t("v2.click.copyLink")}
                        copiedLabel={t("v2.click.copied")}
                      />
                      <Link
                        href={`${href({ period: null })}#trend`}
                        className="inline-flex min-h-11 items-center text-sm font-bold text-[var(--v2-muted)] no-underline hover:underline"
                      >
                        {t("v2.click.trendUnpin")}
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-4 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.click.trendPinHint")}</p>
              )}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--v2-border)] pt-6">
                <div>
                  <p className="m-0 font-bold">{t("v2.exTrend")}</p>
                  <p className="mt-1 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.exTrendUnit")}</p>
                </div>
                <div className="flex rounded-full bg-white p-1" role="group" aria-label={t("v2.exTrend")}>
                  {(["day", "week", "month"] as Granularity[]).map((g) => {
                    const locked = (!isAccount && g !== "month") || (g === "day" && timeframe !== 3);
                    const active = granularity === g;
                    return locked ? (
                      <span key={g} aria-disabled="true" className="inline-flex h-9 items-center gap-1 rounded-full px-4 text-sm text-[var(--v2-muted)]">{t(`explorer.${g}`)}<Lock className="h-3.5 w-3.5" aria-hidden="true" /></span>
                    ) : (
                      <a key={g} href={href({ g, period: null })} aria-current={active ? "true" : undefined} className={cn("inline-flex h-9 items-center rounded-full px-4 text-sm no-underline", active ? "bg-[var(--accent)] font-bold text-white" : "text-[var(--v2-ink)] hover:bg-[var(--v2-region-card)]")}>{t(`explorer.${g}`)}</a>
                    );
                  })}
                </div>
              </div>
              {granularity === "day" ? (
                <TrendLine
                  ariaLabel={t("v2.exReach")}
                  max={chartMax}
                  points={points.map((point) => ({
                    period: point.period,
                    label: periodLabel(point.period),
                    title: `${periodLabel(point.period)} · ${formatInt(point.value, locale)}`,
                    value: point.value,
                    selected: pinnedPoint?.period === point.period,
                    href: `${href({ period: pinnedPoint?.period === point.period ? null : point.period })}#trend`,
                  }))}
                />
              ) : (
                <div className="relative">
                <TrendBars
                  ariaLabel={t("v2.exReach")}
                  max={chartMax}
                  bars={[
                    ...(!isAccount && blurredPeriod
                      ? [{
                          period: blurredPeriod,
                          label: periodLabel(blurredPeriod),
                          title: "",
                          value: 0,
                          illustrative: true,
                          heightPct: 88,
                        }]
                      : []),
                    ...displayPoints.map((point, pointIndex, visible) => ({
                    period: point.period,
                    label: periodLabel(point.period),
                    title: `${periodLabel(point.period)} · ${formatInt(point.value, locale)}`,
                    value: point.value,
                    tone: pointIndex === visible.length - 1 ? ("latest" as const) : ("earlier" as const),
                    selected: pinnedPoint?.period === point.period,
                    ariaLabel: t("v2.click.trendBarAria", {
                      period: periodLabel(point.period),
                      value: formatInt(point.value, locale),
                    }),
                    href: `${href({ period: pinnedPoint?.period === point.period ? null : point.period })}#trend`,
                    })),
                  ]}
                />
                {!isAccount && blurredPeriod && (
                  <div className="absolute top-20 left-2 w-[min(280px,calc(100%-16px))] rounded-[20px] bg-white p-5 shadow-xl md:top-20 md:left-10">
                    <p className="m-0 flex items-center gap-1.5 text-xs font-bold tracking-wide text-[var(--accent)] uppercase">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("v2.lockTrendCardKicker")}
                    </p>
                    <p className="mt-2 mb-0 text-lg leading-snug font-bold text-[var(--v2-ink)]">{t("v2.lockTrendCardTitle")}</p>
                    <p className="mt-1 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.lockTrendCardSub")}</p>
                    <PopoverLeadButton
                      source={leadSource("network-v2-lock-trend", { scope: scopeLabel })}
                      label={t("v2.lockTrendCardCta")}
                      className="mt-4 w-full"
                    />
                  </div>
                )}
                </div>
              )}
              {isAccount ? (
                <div className="aw-num mt-2 flex justify-between text-xs text-[var(--v2-muted)]">
                  <span>{chartPoints[0] ? periodLabel(chartPoints[0].period) : ""}</span>
                  <span>{chartPoints.length > 2 ? periodLabel(chartPoints[Math.floor(chartPoints.length / 2)].period) : ""}</span>
                  <span>{chartPoints.length > 0 ? periodLabel(chartPoints[chartPoints.length - 1].period) : ""}</span>
                </div>
              ) : (
                <TrendTimeline
                  lockedLabels={blurredPeriod ? [monthLabel(blurredPeriod.slice(0, 7))] : []}
                  allowedLabels={displayPoints.map((point) => monthLabel(point.period.slice(0, 7)))}
                  ariaLabel={t("v2.click.trendBlurredAria")}
                  leadSource={leadSource("network-v2-lock-trend", { scope: scopeLabel })}
                />
              )}
              {!isAccount && <p className="mt-3 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.lockTimeframeCaption")}</p>}
              {points.length === 0 && <p className="mt-3 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.monthNoData")}</p>}
              {lift != null && Math.abs(lift) >= 1 && (
                <p className="mt-4 mb-0 font-bold">
                  {lift > 0
                    ? t("explorer.weekendAbove", { pct: formatPct(lift, locale, 0) })
                    : t("explorer.weekendBelow", { pct: formatPct(Math.abs(lift), locale, 0) })}
                </p>
              )}
              </div>
            </>
          ) : (
            <div className="mt-6">{empty}</div>
          )}
        </div></Reveal>

        {/* Category structure */}
        <Reveal className="mt-16"><div id="categories" className="scroll-mt-40">
          {heading2(t("v2.exCatA"), t("v2.exCatB"))}
          {places && (
            <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">
              {t("v2.exCatSub")} · {categoryScopeLabel} ·{" "}
              {formatBeDate(places.date, locale)}
            </p>
          )}
          {classifiedScoped > 0 ? (
            <>
              <FlipList className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {scopedCategories.map((cat, index) => {
                  const label = t(`v2.categoryGroups.${cat.code}`);
                  const image = categoryImage(cat.code);
                  const share = classifiedScoped > 0 ? (cat.scoped / classifiedScoped) * 100 : 0;
                  return (
                    <DataPopover
                      key={cat.code}
                      dataFlipKey={cat.code}
                      title={label}
                      closeLabel={t("v2.click.close")}
                      ariaLabel={t("v2.click.categoryCardAria", { category: label })}
                      wrapperClassName="relative isolate min-w-0"
                      triggerClassName="relative flex h-full w-full flex-col overflow-hidden rounded-[24px] border border-[var(--v2-border)] bg-white text-left text-[var(--v2-ink)] transition-shadow duration-500 hover:shadow-[inset_0_0_0_2px_var(--accent)]"
                      trigger={<>
                      {image && (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element -- decorative category photo */}
                          <span className="relative block h-36 shrink-0 overflow-hidden bg-[var(--v2-ink)]">
                            <img src={image} alt="" aria-hidden="true" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                          </span>
                        </>
                      )}
                      <p className={cn("m-0 flex items-start justify-between gap-2 text-lg leading-6 font-medium", image ? "absolute top-24 right-5 left-5 text-white" : "px-5 pt-5")}>
{label}
                      </p>
                      <div className="flex flex-1 flex-col px-5 py-5">
                        <p className="aw-num m-0 text-[36px] leading-none font-medium text-[var(--accent)]">
                          {classifiedScoped > 0 ? (
                            <AnimatedNumber value={(cat.scoped / classifiedScoped) * 100} format="pct0" locale={locale} delay={index * 35} />
                          ) : (
                            "—"
                          )}
                        </p>
                        <p className="mt-1 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.exShareOfPlaces")}</p>
                        <span aria-hidden="true" className="mt-3 block h-1 overflow-hidden rounded-full bg-[var(--v2-border)]">
                          <span className="block h-full rounded-full bg-[var(--accent)] transition-[width] duration-500" style={{ width: `${classifiedScoped > 0 ? Math.min(100, (cat.scoped / classifiedScoped) * 100) : 0}%` }} />
                        </span>
                        <p className="aw-num mt-4 mb-0 text-sm">
                          <span className="block text-[var(--v2-muted)]">{t("common.places")}</span>
                          <span className="text-2xl font-medium"><AnimatedNumber value={cat.scoped} locale={locale} delay={index * 35} /></span>
                        </p>
                        <span className="mt-4 flex items-center justify-between rounded-full border border-[var(--v2-border)] px-4 py-2.5 text-sm font-medium text-[var(--accent)]">
                          {t("v2.categoryInfo")}
                          <Lock className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                      </>}
                    >
                      <h3 className="m-0 pr-10 text-lg font-bold text-[var(--v2-ink)]">{label}</h3>
                      <p className="mt-1 mb-0 text-sm text-[var(--v2-muted)]">{scopeLabel} · {timeframeLabel}</p>
                      <dl className="mt-4 space-y-2 text-sm">
                        <div className="flex items-baseline justify-between gap-4">
                          <dt className="text-[var(--v2-muted)]">{t("common.places")}</dt>
                          <dd className="aw-num m-0 font-bold text-[var(--v2-ink)]">{formatInt(cat.scoped, locale)}</dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-4">
                          <dt className="text-[var(--v2-muted)]">{t("v2.exShareOfPlaces")}</dt>
                          <dd className="aw-num m-0 font-bold text-[var(--v2-ink)]">{formatPct(share, locale)}</dd>
                        </div>
                        {REGION_CODES.map((code) => (
                          <div key={code} className="flex items-baseline justify-between gap-4">
                            <dt className="text-[var(--v2-muted)]">{regionLabel(code)}</dt>
                            <dd className="aw-num m-0 font-bold text-[var(--v2-ink)]">{formatInt(cat.byMien[code], locale)}</dd>
                          </div>
                        ))}
                      </dl>
                      <div className="mt-4">
                        <LeadCtaButton source={leadSource("network-v2-category", { category: cat.code, scope: scopeLabel, timeframe: `${timeframe}m` })} label={t("v2.exCatCtaButton")} />
                      </div>
                    </DataPopover>
                  );
                })}
              </FlipList>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[24px] bg-[var(--v2-region-card)] px-6 py-6 md:px-8">
                <div>
                  <p className="m-0 text-xl font-medium">{t("v2.exCatCtaTitle")}</p>
                  <p className="mt-1 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.exCatCtaSub")}</p>
                </div>
                <LeadCtaButton source="network-v2-category" label={t("v2.exCatCtaButton")} />
              </div>
              <p className="mt-3 mb-0 text-sm text-[var(--v2-muted)]">
                {t("explorer.categoryNote", {
                  total: formatInt(classifiedScoped, locale),
                  unclassified: formatInt(unclassifiedScoped, locale),
                })}
              </p>
            </>
          ) : (
            <div className="mt-6">{empty}</div>
          )}
        </div></Reveal>

        {/* Region matrix: 6 Figma groups x 3 regions, share/count toggle */}
        <Reveal className="mt-16"><div>
          <div id="matrix" className="mt-16 min-w-0 scroll-mt-40">
            {heading2(t("v2.exMatrixA"), t("v2.exMatrixB"))}
            {(region || provinceCode) && (
              <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.matrixException")}</p>
            )}
            {matrixHasData ? (
              <div className="mt-6 overflow-x-auto rounded-[24px] border border-[var(--v2-control-border)] bg-[#f7f7f7] p-5 md:p-8">
                <div className="flex min-w-[560px] flex-wrap items-center justify-between gap-3">
                  <p className="m-0 text-sm text-[var(--v2-muted)]">
                    {t("v2.exMatrixSub")}
                    {matrixData && <> · {t("v2.matrixCaption", { date: formatBeDate(matrixData.date, locale) })}</>}
                  </p>
                  <div className="flex items-center gap-1 rounded-full bg-[#f0f0f0] p-1" role="group" aria-label={t("v2.exMatrixView")}>
                    {(["share", "count"] as const).map((view) => (
                      <a
                        key={view}
                        href={`${href({ mv: view === "count" ? "count" : null })}#matrix`}
                        aria-current={matrixView === view ? "true" : undefined}
                        className={cn(
                          "inline-flex h-9 items-center rounded-full px-4 text-sm font-medium whitespace-nowrap no-underline transition-colors",
                          matrixView === view
                            ? "bg-white font-medium text-[var(--accent)]"
                            : "text-[var(--v2-muted)] hover:text-[var(--v2-ink)]"
                        )}
                      >
                        {view === "share" ? t("v2.exMatrixShare") : t("v2.exMatrixCount")}
                      </a>
                    ))}
                  </div>
                </div>
                <table className="mt-4 w-full min-w-[560px] border-separate border-spacing-1 text-sm">
                  <thead>
                    <tr className="text-[var(--v2-muted)]">
                      <th className="py-2 pr-2 text-left font-medium">{t("v2.exMatrixGroup")}</th>
                      {REGION_CODES.map((code) => (
                        <th key={code} className="px-1 py-2 text-center font-medium">
                          <span className={cn(region === code && "font-bold text-[var(--accent)] underline")}>
                            {regionLabel(code)}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matrixCategories.map((cat) => (
                      <tr key={cat.code}>
                        <td className="w-[22%] py-1 pr-2 font-medium whitespace-nowrap text-[var(--v2-ink)]">
                          {t(`v2.categoryGroups.${cat.code}`)}
                        </td>
                        {REGION_CODES.map((code) => {
                          const share = matrixShare(cat, code);
                          const count = cat.byMien[code];
                          const metric = matrixView === "share" ? share : count;
                          const metricMax = matrixView === "share" ? 40 : matrixMaxCount;
                          return (
                            <td key={code} className="p-0">
                              <div
                                aria-label={t("v2.click.matrixCellAria", {
                                  category: t(`v2.categoryGroups.${cat.code}`),
                                  region: regionLabel(code),
                                  places: formatInt(count, locale),
                                  pct: formatPct(share, locale),
                                })}
                                title={`${t(`v2.categoryGroups.${cat.code}`)} · ${regionLabel(code)}: ${formatInt(count, locale)} ${t("common.places")} (${formatPct(share, locale)})`}
                                className={cn(
                                  "aw-num flex min-h-11 items-center justify-center rounded-lg px-2 py-2 text-center font-medium transition-[colors,box-shadow] duration-[450ms]",
                                  region === code && "shadow-[inset_0_0_0_2px_var(--v2-ink)]"
                                )}
                                style={{
                                  backgroundColor: `color-mix(in srgb, ${seqColorV2(metric, metricMax)} 82%, transparent)`,
                                  color: seqTextColorV2(metric, metricMax),
                                }}
                              >
                                {matrixView === "share" ? (
                                  <AnimatedNumber value={share} format="pct1" locale={locale} duration={450} />
                                ) : (
                                  <AnimatedNumber value={count} format="int" locale={locale} duration={450} />
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                    <tr className="font-bold">
                      <td className="py-3 pr-2">
                        {matrixView === "share" ? t("v2.exMatrixTotalShare") : t("v2.exMatrixTotalPlaces")}
                      </td>
                      {REGION_CODES.map((code) => (
                        <td key={code} className="aw-num px-2 py-3 text-center">
                          {matrixView === "share"
                            ? formatPct(100, locale, 0)
                            : formatInt(matrixColTotal(code), locale)}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
                <p className="mt-2 mb-0 flex min-w-[560px] items-center gap-2 text-sm text-[var(--v2-muted)]">
                  <span>{matrixView === "share" ? t("v2.exShareLow") : t("v2.exCountLow")}</span>
                  {[0.15, 0.35, 0.55, 0.75, 1].map((f) => (
                    <span key={f} aria-hidden="true" className="h-2.5 w-6 rounded-sm" style={{ backgroundColor: seqColorV2(f * 40, 40) }} />
                  ))}
                  <span>{t("v2.exShareHigh")}</span>
                </p>
              </div>
            ) : (
              <div className="mt-6">{empty}</div>
            )}
          </div>
        </div></Reveal>

      </Section>

      {/* Explore CTA Band (Figma): full-width, outside the Section container */}
      <Reveal><div className="relative isolate overflow-hidden bg-[linear-gradient(100deg,#b74544_0%,var(--accent)_45%,#9d2724_100%)] py-12 text-white">
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative A pattern asset */}
        <img src="/assets/brand/a-pattern.svg" alt="" aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 h-full w-64 object-cover" />
        <div className="aw-container relative">
          <div className="md:ml-64">
            <Logo variant="wordmark" tone="white" width={112} />
            <h2 className="mt-3 mb-0 max-w-2xl text-[32px] leading-tight font-medium tracking-tight md:text-[44px]">{t("v2.exCtaTitle")}</h2>
            <p className="mt-3 mb-0 max-w-xl text-base text-white/85">{t("v2.exCtaSub")}</p>
            <div className="mt-6">
              <LeadCtaButton source={leadSource("network-v2-explorer", { scope: fullScopeLabel, region: region ?? undefined, province: provinceCode ?? undefined, timeframe: `${timeframe}m` })} label={t("v2.ctaLead")} variant="light" />
            </div>
          </div>
        </div>
      </div></Reveal>
      </MotionScope>
    </main>
  );
}
