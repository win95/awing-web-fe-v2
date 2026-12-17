import React from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/Section";
import { LeadCtaButton } from "@/components/lead/v2/LeadDialogV2";
import { CopyLinkButton, DataPopover, PartnerPanel } from "./interactions";
import { V2Empty, V2Pill, V2Tabs } from "./parts";
import { BackgroundVideo } from "./BackgroundVideo";
import { categoryImage, NETWORK_V2_ASSETS } from "@/lib/network/assets";
import { AnimatedNumber, Crossfade, FlipList, MotionScope, Reveal, SlideIndicator, TrendBars } from "./motion";
import type { Locale } from "@/lib/i18n/config";
import {
  getPartnersTop,
  getPlacesByCategoryMien,
  getProvincesTop,
  getSnapshot,
  getTimeseries,
} from "@/lib/network/server";
import { getPartnerLogos, normalizeBrandName } from "@/lib/network/strapi";
import {
  aggregateCategories,
  formatBeDate,
  formatBeDateShort,
  formatInt,
  formatPct,
  formatSignedPct,
  leadSource,
  parseCategory,
  parsePartnerId,
  parsePeriod,
  parseProvinceCode,
  parseRegion,
  provinceLabel,
  seqColorV2,
  seqTextColorV2,
  weekendLiftPct,
  REGION_CODES,
  REGION_MIEN,
  type RegionCode,
} from "@/lib/network/shared";
import { cn } from "@/lib/utils";
import { ArrowUpRight, Bookmark, Check, ChevronDown, Info, Lock, MapPin, Pin, Share2 } from "lucide-react";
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
  const region = parseRegion(query.region);
  const provinceCode = parseProvinceCode(query.province);
  // Guest locks (Figma): month granularity + current month only; account unlocks both.
  const granularity: Granularity = !isAccount
    ? "month"
    : query.g === "week" || query.g === "month" ? query.g : "day";
  const now = new Date();
  const monthOptions = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    return d.toISOString().slice(0, 7);
  });
  const currentMonth = monthOptions[0];
  const selectedMonth = isAccount && typeof query.month === "string" && monthOptions.includes(query.month) ? query.month : currentMonth;
  const monthLabel = (ym: string) => {
    const [y, m] = ym.split("-");
    return t("v2.monthOption", { month: Number(m), year: y });
  };

  const [snapshot, provincesTop, partnersTop, timeseries, places, partnerLogos] = await Promise.all([
    getSnapshot({ region: region ?? undefined, province: provinceCode ?? undefined }),
    getProvincesTop(),
    getPartnersTop({ region: region ?? undefined, province: provinceCode ?? undefined }),
    getTimeseries(granularity),
    getPlacesByCategoryMien(),
    getPartnerLogos(locale),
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
  const empty = <V2Empty title={t("common.emptyTitle")} description={t("common.emptyDesc")} />;

  const knownCategories = new Set<string>([
    ...((places?.rows.map((row) => row.business_category).filter(Boolean) as string[]) ?? []),
    ...((partnersTop?.partners.map((x) => x.business_category).filter(Boolean) as string[]) ?? []),
  ]);
  const rawCategory = parseCategory(query.category);
  const categoryParam = rawCategory && knownCategories.has(rawCategory) ? rawCategory : null;
  const partnerId = parsePartnerId(query.partner);
  const periodParam = parsePeriod(query.period);

  const href = (
    patch: Partial<
      Record<"region" | "province" | "g" | "month" | "category" | "partner" | "period", string | null>
    >
  ) => {
    const next = new URLSearchParams();
    const state = {
      region,
      province: provinceCode,
      g: granularity,
      month: selectedMonth,
      category: categoryParam,
      partner: null as string | null,
      period: periodParam,
      ...patch,
    };
    if (state.region) next.set("region", state.region);
    if (state.province) next.set("province", state.province);
    if (state.g && state.g !== "day") next.set("g", state.g);
    if (state.month && state.month !== currentMonth) next.set("month", state.month);
    if (state.category) next.set("category", state.category);
    if (state.partner) next.set("partner", state.partner);
    if (state.period) next.set("period", state.period);
    const qs = next.toString();
    return `/${locale}/network/explorer${qs ? `?${qs}` : ""}`;
  };

  const allPoints = timeseries?.points ?? [];
  // Account month filter applies to returned BE window (30 days); older months may be empty.
  const points = isAccount ? allPoints.filter((point) => point.period.startsWith(selectedMonth)) : allPoints;
  const chartPoints = points.map((point) => ({ period: point.period, value: point.value }));
  const chartMax = Math.max(0, ...chartPoints.map((p) => p.value));
  const peak = chartPoints.reduce<(typeof chartPoints)[number] | null>(
    (best, point) => (best == null || point.value > best.value ? point : best),
    null
  );
  const lift = isAccount && granularity === "day" ? weekendLiftPct(points) : null;
  const periodLabel = (period: string) =>
    granularity === "month" ? period : formatBeDateShort(period);

  const categoryData = places ? aggregateCategories(places.rows) : null;
  const scopedCategories = categoryData
    ? categoryData.categories
        .map((cat) => ({ ...cat, scoped: region ? cat.byMien[region] : cat.places }))
        .filter((cat) => cat.scoped > 0)
        .sort((a, b) => b.scoped - a.scoped)
    : [];
  const classifiedScoped = scopedCategories.reduce((sum, cat) => sum + cat.scoped, 0);
  const unclassifiedScoped = places
    ? places.rows
        .filter((row) => !row.business_category && row.mien === (region ? REGION_MIEN[region] : row.mien))
        .reduce((sum, row) => sum + (region || row.mien ? row.places : 0), 0)
    : 0;
  const matrixCategories = categoryData?.categories.slice(0, 6) ?? [];
  const matrixColTotal = (code: RegionCode) =>
    matrixCategories.reduce((sum, cat) => sum + cat.byMien[code], 0);
  const matrixShare = (cat: (typeof matrixCategories)[number], code: RegionCode) =>
    matrixColTotal(code) > 0 ? (cat.byMien[code] / matrixColTotal(code)) * 100 : 0;

  const partners = partnersTop?.partners ?? [];
  const partnerMax = Math.max(0, ...partners.map((p) => p.views));
  const partnersViewsTotal = partners.reduce((sum, x) => sum + x.views, 0);
  // Category filter is client-side on the loaded top list; a deep-linked
  // partner stays visible even if it falls outside the category filter.
  const visiblePartners = categoryParam
    ? partners.filter(
        (x) => x.business_category === categoryParam || x.workspace_id === partnerId
      )
    : partners;
  const pinnedPoint = periodParam
    ? (points.find((point) => point.period === periodParam) ?? null)
    : null;
  const drillMonth =
    isAccount && granularity === "month" && pinnedPoint
      ? pinnedPoint.period.slice(0, 7)
      : null;
  const canDrillPinned = drillMonth != null && monthOptions.includes(drillMonth);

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
      <div className="sticky top-14 z-30 border-b border-[var(--v2-border)] bg-[var(--surface)]/95 backdrop-blur xl:top-[72px]">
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
          <details className="relative order-5 sm:order-none">
            <summary className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-full border border-[var(--v2-control-border)] px-4 text-sm font-medium whitespace-nowrap [&::-webkit-details-marker]:hidden">
              {monthLabel(selectedMonth)}<ChevronDown className="h-4 w-4" aria-hidden="true" />
            </summary>
            <div className="absolute right-0 z-40 mt-2 w-72 rounded-[16px] border border-[var(--v2-border)] bg-[var(--surface)] p-2 shadow-xl">
              {monthOptions.map((ym) => {
                const locked = !isAccount && ym !== currentMonth;
                return locked ? (
                  <span key={ym} aria-disabled="true" className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm text-[var(--v2-muted)]">{monthLabel(ym)}<Lock className="h-4 w-4" aria-hidden="true" /></span>
                ) : (
                  <a key={ym} href={href({ month: ym, period: null })} className={cn("block rounded-lg px-3 py-2.5 text-sm no-underline hover:bg-[var(--v2-region-card)]", ym === selectedMonth ? "font-bold text-[var(--accent)]" : "text-[var(--v2-ink)]")}>{monthLabel(ym)}</a>
                );
              })}
              {!isAccount && (
                <div className="mt-2 border-t border-[var(--v2-border)] px-3 pt-3 pb-1">
                  <p className="m-0 text-sm font-bold">{t("v2.lockMonthTitle")}</p>
                  <LeadCtaButton source="network-v2-lock-month" label={t("v2.lockLeadCta")} variant="text" className="mt-1" />
                </div>
              )}
            </div>
          </details>
          {categoryParam && (
            <span className="order-4 flex w-full flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-4 text-sm font-bold text-white">
                <Check className="h-4 w-4" aria-hidden="true" />
                {t("v2.click.categorySelected", { category: categoryParam })}
              </span>
              <Link
                href={`${href({ category: null })}#categories`}
                className="inline-flex min-h-11 items-center text-sm font-bold text-[var(--accent)] no-underline hover:underline"
              >
                {t("v2.click.clearCategory")}
              </Link>
              <CopyLinkButton
                href={href({})}
                label={t("v2.click.copyLink")}
                copiedLabel={t("v2.click.copied")}
              />
            </span>
          )}
        </div>
      </div>

      <Section className="pb-14 md:pb-20">

        {/* Reach over time */}
        <Reveal className="mt-12"><div id="trend" className="scroll-mt-40">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--v2-border)] pb-4">
            <p className="m-0 text-lg font-medium"><Crossfade changeKey={scopeLabel}>{t("v2.exScopeLine", { scope: scopeLabel })}</Crossfade></p>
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
                    scope: t("common.nationwide"),
                  })}
                </p>
              )}
            </div>
          </div>

          {snapshot ? (
            <>
              <div className="mt-8 rounded-[24px] bg-[#f7f7f7] p-5 md:p-8">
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
                        <AnimatedNumber value={snapshot.views} locale={locale} duration={600} />
                      </span>
                    </>
                  }
                >
                  <h3 className="m-0 pr-10 text-lg font-bold text-[var(--v2-ink)]">{t("v2.exTotalReach")}</h3>
                  <p className="mt-2 mb-0 text-sm leading-6 text-[var(--v2-muted)]">{t("v2.click.summaryTotalDef")}</p>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-[var(--v2-muted)]">{t("v2.click.exactValue")}</dt>
                      <dd className="aw-num m-0 font-bold text-[var(--v2-ink)]">{formatInt(snapshot.views, locale)}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-[var(--v2-muted)]">{t("v2.click.period")}</dt>
                      <dd className="aw-num m-0 font-bold text-[var(--v2-ink)]">
                        {formatBeDate(snapshot.from, locale)} – {formatBeDate(snapshot.to, locale)}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-3 mb-0 text-sm font-bold text-[var(--v2-ink)]">
                    {t("v2.click.summaryScope", { scope: scopeLabel })}
                  </p>
                  <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">{t("explorer.trendNationwideNote")}</p>
                </DataPopover>
                <DataPopover
                  title={t("v2.exAvgMonth")}
                  closeLabel={t("v2.click.close")}
                  wrapperClassName="min-w-0"
                  triggerClassName="block h-full w-full p-5 text-left transition-shadow hover:shadow-[inset_0_0_0_2px_var(--accent)] md:p-7"
                  trigger={
                    <>
                      <span className="flex items-center gap-1.5 text-sm text-[var(--v2-muted)]">
                        {`${t("v2.exAvgMonth")} · ${scopeLabel}`}
                        <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </span>
                      <span className="aw-num mt-2 block text-[28px] leading-none font-medium break-words md:text-[36px]">
                        {isAccount ? (
                          <>
                            <AnimatedNumber value={snapshot.per_day} locale={locale} duration={600} delay={40} />
                            <span className="text-base text-[var(--v2-muted)]"> {t("explorer.perDaySuffix")}</span>
                          </>
                        ) : (
                          <AnimatedNumber value={snapshot.views} locale={locale} duration={600} delay={40} />
                        )}
                      </span>
                    </>
                  }
                >
                  <h3 className="m-0 pr-10 text-lg font-bold text-[var(--v2-ink)]">{t("v2.exAvgMonth")}</h3>
                  <p className="mt-2 mb-0 text-sm leading-6 text-[var(--v2-muted)]">
                    {isAccount ? t("v2.click.summaryAvgAccountDef") : t("v2.click.summaryAvgGuestDef")}
                  </p>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-[var(--v2-muted)]">{t("v2.click.exactValue")}</dt>
                      <dd className="aw-num m-0 font-bold text-[var(--v2-ink)]">
                        {formatInt(isAccount ? snapshot.per_day : snapshot.views, locale)}
                        {isAccount ? ` ${t("explorer.perDaySuffix")}` : ""}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-[var(--v2-muted)]">{t("v2.click.period")}</dt>
                      <dd className="aw-num m-0 font-bold text-[var(--v2-ink)]">
                        {formatBeDate(snapshot.from, locale)} – {formatBeDate(snapshot.to, locale)}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-3 mb-0 text-sm font-bold text-[var(--v2-ink)]">
                    {t("v2.click.summaryScope", { scope: scopeLabel })}
                  </p>
                </DataPopover>
                <div className="min-w-0">
                  {peak ? (
                    <Link
                      href={`${href({ period: peak.period })}#trend`}
                      aria-label={t("v2.click.peakPin")}
                      className="block h-full p-5 text-[var(--v2-ink)] no-underline transition-shadow hover:shadow-[inset_0_0_0_2px_var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] md:p-7"
                    >
                      <span className="flex items-center gap-1.5 text-sm text-[var(--v2-muted)]">
                        {`${t("v2.exPeak")} · ${t("common.nationwide")}`}
                        <Pin className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                      </span>
                      <span className="aw-num mt-2 block text-[28px] leading-none font-medium break-words md:text-[36px]">
                        <AnimatedNumber value={peak.value} locale={locale} duration={600} delay={80} />
                        <span className="text-base text-[var(--v2-muted)]"> · {periodLabel(peak.period)}</span>
                      </span>
                    </Link>
                  ) : (
                    <div className="p-5 md:p-7">
                      <p className="m-0 text-sm text-[var(--v2-muted)]">{`${t("v2.exPeak")} · ${t("common.nationwide")}`}</p>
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
                        {` · ${t("common.nationwide")}`}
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
                      {canDrillPinned && drillMonth && (
                        <Link
                          href={`${href({ g: "week", month: drillMonth, period: null })}#trend`}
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
                    const locked = !isAccount && g !== "month";
                    const active = granularity === g;
                    return locked ? (
                      <span key={g} aria-disabled="true" className="inline-flex h-9 items-center gap-1 rounded-full px-4 text-sm text-[var(--v2-muted)]">{t(`explorer.${g}`)}<Lock className="h-3.5 w-3.5" aria-hidden="true" /></span>
                    ) : (
                      <a key={g} href={href({ g, period: null })} aria-current={active ? "true" : undefined} className={cn("inline-flex h-9 items-center rounded-full px-4 text-sm no-underline", active ? "bg-[var(--accent)] font-bold text-white" : "text-[var(--v2-ink)] hover:bg-[var(--v2-region-card)]")}>{t(`explorer.${g}`)}</a>
                    );
                  })}
                </div>
              </div>
              <div className="relative">
              <TrendBars
                ariaLabel={t("v2.exReach")}
                max={chartMax}
                bars={[
                  ...(!isAccount
                    ? [62].map((h, i) => ({
                        period: `blur-${i}`,
                        label: "",
                        title: "",
                        value: h,
                        blurred: true,
                        ariaLabel: t("v2.click.trendBlurredAria"),
                        leadSource: leadSource("network-v2-lock-trend", {
                          scope: scopeLabel,
                          category: categoryParam,
                        }),
                      }))
                    : []),
                  ...(isAccount ? points : points.slice(-2)).map((point, pointIndex, visible) => {
                    const drill =
                      isAccount &&
                      granularity === "month" &&
                      monthOptions.includes(point.period.slice(0, 7));
                    return {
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
                      href: drill
                        ? `${href({ g: "week", month: point.period.slice(0, 7), period: null })}#trend`
                        : `${href({
                            period: pinnedPoint?.period === point.period ? null : point.period,
                          })}#trend`,
                    };
                  }),
                ]}
              />
              {!isAccount && (
                <div className="absolute top-1/2 left-[6%] w-72 max-w-[80%] -translate-y-1/2 rounded-[16px] border border-[var(--v2-border)] bg-white p-5 text-center shadow-[0_16px_40px_rgba(34,34,34,0.12)]">
                  <p className="m-0 flex items-center justify-center gap-1.5 text-sm font-bold text-[var(--accent)]"><Lock className="h-4 w-4" aria-hidden="true" />{t("v2.lockTrendCardKicker")}</p>
                  <p className="mt-2 mb-0 font-bold">{t("v2.lockTrendCardTitle")}</p>
                  <p className="mt-1 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.lockTrendCardSub")}</p>
                  <LeadCtaButton source="network-v2-lock-trend" label={t("v2.lockTrendCardCta")} className="mt-4 w-full justify-center" />
                </div>
              )}
              </div>
              <div className="aw-num mt-2 flex justify-between text-xs text-[var(--v2-muted)]">
                <span>{chartPoints[0] ? periodLabel(chartPoints[0].period) : ""}</span>
                <span>{chartPoints.length > 2 ? periodLabel(chartPoints[Math.floor(chartPoints.length / 2)].period) : ""}</span>
                <span>{chartPoints.length > 0 ? periodLabel(chartPoints[chartPoints.length - 1].period) : ""}</span>
              </div>
              {!isAccount && <p className="mt-3 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.lockTrendCaption")}</p>}
              {isAccount && points.length === 0 && <p className="mt-3 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.monthNoData")}</p>}
              {(region || selectedProvince) && (
                <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">{t("explorer.trendNationwideNote")}</p>
              )}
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
              {t("v2.exCatSub")} · {selectedProvince ? t("common.nationwide") : scopeLabel} ·{" "}
              {formatBeDate(places.date, locale)}
            </p>
          )}
          {scopedCategories.length > 0 ? (
            <>
              <FlipList className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {scopedCategories.slice(0, 6).map((cat, index) => {
                  const selected = categoryParam === cat.category;
                  const image = categoryImage(cat.category);
                  return (
                    <Link
                      key={cat.category}
                      data-flip-key={cat.category}
                      href={`${href({ category: selected ? null : cat.category })}#categories`}
                      aria-current={selected ? "true" : undefined}
                      aria-label={t("v2.click.categoryCardAria", { category: cat.category })}
                      className={cn(
                        "relative isolate flex flex-col overflow-hidden rounded-[24px] border border-[var(--v2-border)] bg-white text-[var(--v2-ink)] no-underline transition-[colors,box-shadow] duration-500 hover:shadow-[inset_0_0_0_2px_var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
                        selected && "shadow-[inset_0_0_0_3px_var(--accent)]"
                      )}
                    >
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
                        {cat.category}
                        {selected && (
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--v2-ink)] text-white">
                            <Check className="h-4 w-4" aria-hidden="true" />
                          </span>
                        )}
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
                          <span className="text-lg font-bold"><AnimatedNumber value={cat.scoped} locale={locale} delay={index * 35} /></span>
                        </p>
                        <span className="mt-4 flex items-center justify-between rounded-full border border-[var(--v2-border)] px-4 py-2.5 text-sm font-medium text-[var(--accent)]">
                          {t("v2.exCatViewPartners")}
                          {!isAccount && <Lock className="h-4 w-4" aria-hidden="true" />}
                        </span>
                      </div>
                    </Link>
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

        {/* Partners + matrix */}
        <Reveal className="mt-16"><div>
          <div id="partners" className="min-w-0 scroll-mt-40">
            {heading2(t("v2.exPartnersA"), t("v2.exPartnersB"))}
            <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">
              {t("v2.exPartnersSub")} · {scopeLabel}
              {categoryParam &&
                ` · ${t("v2.click.partnersFiltered", {
                  count: visiblePartners.filter((x) => x.business_category === categoryParam).length,
                  category: categoryParam,
                })}`}
            </p>
            {partners.length > 0 ? (
              visiblePartners.length > 0 ? (
                <FlipList as="ol" className="mt-6 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-3 xl:grid-cols-5">
                  {visiblePartners.slice(0, 10).map((partner) => {
                    const logo = partnerLogos.get(normalizeBrandName(partner.workspace_name));
                    return (
                      <li
                        key={partner.workspace_id}
                        data-flip-key={partner.workspace_id}
                        className="min-w-0 rounded-[20px] bg-[#f7f7f7] p-5"
                      >
                        <PartnerPanel
                          name={partner.workspace_name}
                          subtitle={partner.business_category}
                          logoUrl={logo}
                          defaultOpen={partnerId === partner.workspace_id}
                          ariaLabel={t("v2.click.partnerAria", { name: partner.workspace_name })}
                          closeLabel={t("v2.click.close")}
                          copyHref={`${href({ partner: String(partner.workspace_id) })}#partners`}
                          copyLabel={t("v2.click.copyLink")}
                          copiedLabel={t("v2.click.copied")}
                          leadSource={leadSource("network-v2-partner", {
                            partner_id: partner.workspace_id,
                            partner: partner.workspace_name,
                            category: partner.business_category,
                            scope: scopeLabel,
                            region: region ?? undefined,
                            province: provinceCode ?? undefined,
                          })}
                          leadLabel={
                            partner.business_category
                              ? t("v2.click.partnerLeadCategory", { category: partner.business_category })
                              : t("v2.click.partnerLead")
                          }
                          stats={[
                            { label: t("common.reach"), value: formatInt(partner.views, locale) },
                            { label: t("common.places"), value: formatInt(partner.places, locale) },
                            { label: t("v2.click.rank"), value: `#${partner.rank}` },
                            {
                              label: t("v2.click.shareInScope"),
                              value:
                                partnersViewsTotal > 0
                                  ? formatPct((partner.views / partnersViewsTotal) * 100, locale)
                                  : "—",
                            },
                            {
                              label: t("v2.click.avgPerPlace"),
                              value:
                                partner.places > 0
                                  ? formatInt(partner.views / partner.places, locale)
                                  : "—",
                            },
                            ...(partner.workspace_class
                              ? [{ label: t("v2.click.workspaceClass"), value: partner.workspace_class }]
                              : []),
                          ]}
                          triggerClassName="flex h-full w-full flex-col items-stretch gap-1 text-left"
                          trigger={
                            <>
                              <span className="aw-num text-sm text-[var(--v2-muted)]">{String(partner.rank).padStart(2, "0")}</span>
                              {logo && (
                                // eslint-disable-next-line @next/next/no-img-element -- Strapi media logo, host from env
                                <img src={logo} alt="" className="mt-2 h-8 w-24 object-contain object-left" loading="lazy" />
                              )}
                              <span className="mt-3 block truncate font-medium">{partner.workspace_name}</span>
                              <span className="block truncate text-sm text-[var(--v2-muted)]">{partner.business_category ?? "—"}</span>
                              <span className="aw-num mt-4 block text-[26px] leading-none font-medium text-[var(--accent)]">
                                <AnimatedNumber value={partner.views} locale={locale} />
                              </span>
                              <span className="mt-1 block text-sm text-[var(--v2-muted)]">{t("common.reach")} · <AnimatedNumber value={partner.places} locale={locale} /> {t("common.places")}</span>
                              <span aria-hidden="true" className="mt-3 block h-1 overflow-hidden rounded-full bg-[var(--v2-border)]">
                                <span className="block h-full rounded-full bg-[var(--accent)] transition-[width] duration-500" style={{ width: `${partnerMax > 0 ? Math.min(100, (partner.views / partnerMax) * 100) : 0}%` }} />
                              </span>
                            </>
                          }
                        />
                      </li>
                    );
                  })}
                </FlipList>
              ) : (
                <div className="mt-6 rounded-[20px] bg-[var(--v2-region-card)] px-5 py-6">
                  <p className="m-0 font-bold">{t("v2.click.partnersEmptyCategory")}</p>
                  <Link
                    href={`${href({ category: null })}#partners`}
                    className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-[var(--accent)] no-underline hover:underline"
                  >
                    {t("v2.click.clearCategory")}
                  </Link>
                </div>
              )
            ) : (
              <div className="mt-6">{empty}</div>
            )}
          </div>

          <div id="matrix" className="mt-16 min-w-0 scroll-mt-40">
            {heading2(t("v2.exMatrixA"), t("v2.exMatrixB"))}
            {places && (
              <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">
                {t("v2.exMatrixSub")} · {formatBeDate(places.date, locale)}
              </p>
            )}
            <p className="mt-1 mb-0 text-sm font-bold text-[var(--accent)]">{t("v2.click.matrixHint")}</p>
            {matrixCategories.length > 0 ? (
              <div className="mt-6 overflow-x-auto rounded-[24px] bg-[#f7f7f7] p-5 md:p-8">
                <table className="w-full min-w-[440px] border-separate border-spacing-1 text-sm">
                  <thead>
                    <tr className="text-left text-[var(--v2-muted)]">
                      <th className="py-1 pr-2 font-bold">{t("common.category")}</th>
                      {REGION_CODES.map((code) => (
                        <th key={code} className="px-1 py-1 text-right font-bold">
                          <Link
                            href={`${href({
                              region: region === code ? null : code,
                              province: null,
                            })}#matrix`}
                            aria-current={region === code ? "true" : undefined}
                            aria-label={t("v2.click.matrixRegionAria", { region: regionLabel(code) })}
                            className={cn(
                              "inline-flex min-h-11 items-center rounded-lg px-2 no-underline hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]",
                              region === code ? "text-[var(--accent)] underline" : "text-[var(--v2-muted)]"
                            )}
                          >
                            {regionLabel(code)}
                          </Link>
                        </th>
                      ))}
                      <th className="py-1 pl-2 text-right font-bold">{t("explorer.matrixTotal")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matrixCategories.map((cat) => {
                      const rowSelected = categoryParam === cat.category;
                      return (
                        <tr key={cat.category} className={rowSelected ? "bg-[var(--v2-region-card)]" : undefined}>
                          <td className="max-w-[180px] py-1 pr-2 font-bold">
                            <Link
                              href={`${href({ category: rowSelected ? null : cat.category })}#matrix`}
                              aria-current={rowSelected ? "true" : undefined}
                              aria-label={t("v2.click.matrixCategoryAria", { category: cat.category })}
                              className={cn(
                                "inline-flex min-h-11 items-center rounded-lg px-1 no-underline hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]",
                                rowSelected ? "text-[var(--accent)] underline" : "text-[var(--v2-ink)]"
                              )}
                            >
                              {cat.category}
                            </Link>
                          </td>
                          {REGION_CODES.map((code) => {
                            const cellSelected = rowSelected && region === code;
                            const share = matrixShare(cat, code);
                            return (
                              <td key={code} className="p-0">
                                <Link
                                  href={`${href({
                                    region: cellSelected ? null : code,
                                    province: null,
                                    category: cellSelected ? null : cat.category,
                                  })}#matrix`}
                                  aria-current={cellSelected ? "true" : undefined}
                                  aria-label={t("v2.click.matrixCellAria", {
                                    category: cat.category,
                                    region: regionLabel(code),
                                    places: formatInt(cat.byMien[code], locale),
                                    pct: formatPct(share, locale, 0),
                                  })}
                                  title={`${cat.category} · ${regionLabel(code)}: ${formatInt(cat.byMien[code], locale)} ${t("common.places")} (${formatPct(share, locale)})`}
                                  className={cn(
                                    "aw-num flex min-h-11 flex-col items-center justify-center rounded-lg px-2 py-2 font-medium no-underline transition-[colors,box-shadow] duration-[450ms] hover:shadow-[inset_0_0_0_2px_var(--v2-ink)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]",
                                    cellSelected && "shadow-[inset_0_0_0_3px_var(--v2-ink)]"
                                  )}
                                  style={{
                                    backgroundColor: `color-mix(in srgb, ${seqColorV2(share, 40)} 82%, transparent)`,
                                    color: seqTextColorV2(share, 40),
                                  }}
                                >
                                  <AnimatedNumber value={share} format="pct0" locale={locale} duration={450} />
                                  <span className="text-[11px] leading-4 font-medium opacity-85">
                                    {formatInt(cat.byMien[code], locale)}
                                  </span>
                                </Link>
                              </td>
                            );
                          })}
                          <td className="aw-num py-2 pl-2 text-right font-extrabold">
                            {matrixCategories.reduce((sum, c) => sum + c.places, 0) > 0 ? (
                              <AnimatedNumber
                                value={(cat.places / matrixCategories.reduce((sum, c) => sum + c.places, 0)) * 100}
                                format="pct0"
                                locale={locale}
                                duration={450}
                              />
                            ) : (
                              "—"
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="font-extrabold">
                      <td className="py-2 pr-2">{t("v2.exMatrixTotalShare")}</td>
                      {REGION_CODES.map((code) => (
                        <td key={code} className="aw-num px-2 py-2 text-right">
                          {formatPct(100, locale, 0)}
                        </td>
                      ))}
                      <td className="aw-num py-2 pl-2 text-right">{formatPct(100, locale, 0)}</td>
                    </tr>
                  </tbody>
                </table>
                <p className="mt-3 mb-0 flex items-center gap-2 text-sm text-[var(--v2-muted)]">
                  <span>{t("v2.exShareLow")}</span>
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

        {/* Explore CTA Band (Figma) */}
        <Reveal className="mt-16"><div className="relative isolate overflow-hidden rounded-[24px] bg-[linear-gradient(100deg,#b74544_0%,var(--accent)_45%,#9d2724_100%)] px-6 py-12 text-white md:px-12">
          {/* eslint-disable-next-line @next/next/no-img-element -- decorative A pattern asset */}
          <img src="/assets/brand/a-pattern.svg" alt="" aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 h-full w-64 object-cover opacity-25" />
          <div className="relative md:ml-64">
            <p className="m-0 text-xl font-extrabold tracking-wide">AWING</p>
            <h2 className="mt-3 mb-0 max-w-2xl text-[32px] leading-tight font-medium tracking-tight md:text-[44px]">{t("v2.exCtaTitle")}</h2>
            <p className="mt-3 mb-0 max-w-xl text-base text-white/85">{t("v2.exCtaSub")}</p>
            <div className="mt-6">
              <LeadCtaButton source={leadSource("network-v2-explorer", { scope: scopeLabel, region: region ?? undefined, province: provinceCode ?? undefined, category: categoryParam })} label={t("v2.ctaLead")} variant="light" />
            </div>
          </div>
        </div></Reveal>
      </Section>
      </MotionScope>
    </main>
  );
}
