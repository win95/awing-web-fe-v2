import React from "react";
import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/Section";
import { LeadCtaButton } from "@/components/lead/v2/LeadDialogV2";
import { Segments, V2Empty, V2Pill, V2Tabs } from "./parts";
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
import { ChevronDown, Lock } from "lucide-react";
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
  const asOfDate = snapshot?.asOf.date ?? provincesTop?.asOf.date ?? partnersTop?.as_of ?? null;
  const empty = <V2Empty title={t("common.emptyTitle")} description={t("common.emptyDesc")} />;

  const href = (patch: Partial<Record<"region" | "province" | "g" | "month", string | null>>) => {
    const next = new URLSearchParams();
    const state = { region, province: provinceCode, g: granularity, month: selectedMonth, ...patch };
    if (state.region) next.set("region", state.region);
    if (state.province) next.set("province", state.province);
    if (state.g && state.g !== "day") next.set("g", state.g);
    if (state.month && state.month !== currentMonth) next.set("month", state.month);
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
  const matrixMax = Math.max(
    0,
    ...matrixCategories.flatMap((cat) => REGION_CODES.map((code) => matrixShare(cat, code)))
  );

  const partners = partnersTop?.partners ?? [];
  const partnerMax = Math.max(0, ...partners.map((p) => p.views));

  const heading = (text: string) => (
    <h2 className="m-0 text-[28px] leading-tight font-medium tracking-tight md:text-[36px]">{text}</h2>
  );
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
      <Section className="flex min-h-[300px] flex-col justify-center py-14 md:min-h-[380px]">
        <p className="m-0 text-sm font-bold text-[var(--accent)]"><Crossfade changeKey={scopeLabel}>{scopeLabel}</Crossfade></p>
        <h1 className="mt-3 mb-0 max-w-3xl text-[40px] leading-[1.12] font-medium tracking-tight text-[var(--v2-ink)] md:text-[56px]">
          {t("v2.exHeroA")} <span className="text-[var(--accent)]">{t("v2.exHeroB")}</span>
        </h1>
        <p className="mt-4 mb-0 max-w-2xl text-base text-[var(--v2-muted)]">{t("v2.exSub")}</p>
      </Section>

      {/* Sticky filter bar: region -> province -> time (User flow 02) */}
      <div className="sticky top-14 z-30 border-b border-[var(--v2-border)] bg-[var(--surface)]/95 backdrop-blur xl:top-[72px]">
        <div className="aw-container flex flex-wrap items-center gap-x-5 gap-y-2 py-3">
          <span className="text-sm font-bold">{t("v2.filterRegion")}</span>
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
          {asOfDate && (
            <span className="hidden text-sm text-[var(--v2-muted)] sm:inline">
              {t("common.updated", { date: formatBeDate(asOfDate, locale) })}
            </span>
          )}
        </div>
      </div>

      <Section className="pb-14 md:pb-20">

        {/* Reach over time */}
        <Reveal className="mt-12"><div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              {heading(t("v2.exTrend"))}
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
            <div className="flex flex-wrap gap-2">
              <details className="relative">
                <summary className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-full border border-[var(--v2-control-border)] px-4 text-sm font-bold [&::-webkit-details-marker]:hidden">
                  {monthLabel(selectedMonth)}<ChevronDown className="h-4 w-4" aria-hidden="true" />
                </summary>
                <div className="absolute right-0 z-40 mt-2 w-72 rounded-[16px] border border-[var(--v2-border)] bg-[var(--surface)] p-2 shadow-xl">
                  {monthOptions.map((ym) => {
                    const locked = !isAccount && ym !== currentMonth;
                    return locked ? (
                      <span key={ym} aria-disabled="true" className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm text-[var(--v2-muted)] opacity-60">
                        {monthLabel(ym)}<Lock className="h-4 w-4" aria-hidden="true" />
                      </span>
                    ) : (
                      <a key={ym} href={href({ month: ym })} className={cn("block rounded-lg px-3 py-2.5 text-sm no-underline hover:bg-[var(--v2-region-card)]", ym === selectedMonth ? "font-bold text-[var(--accent)]" : "text-[var(--v2-ink)]")}>{monthLabel(ym)}</a>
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
              <details className="relative">
                <summary className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-full border border-[var(--v2-control-border)] px-4 text-sm font-bold [&::-webkit-details-marker]:hidden">
                  {t(`explorer.${granularity}`)}<ChevronDown className="h-4 w-4" aria-hidden="true" />
                </summary>
                <div className="absolute right-0 z-40 mt-2 w-72 rounded-[16px] border border-[var(--v2-border)] bg-[var(--surface)] p-2 shadow-xl">
                  {(["month", "week", "day"] as Granularity[]).map((g) => {
                    const locked = !isAccount && g !== "month";
                    return locked ? (
                      <span key={g} aria-disabled="true" className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm text-[var(--v2-muted)] opacity-60">
                        {t(`explorer.${g}`)}<Lock className="h-4 w-4" aria-hidden="true" />
                      </span>
                    ) : (
                      <a key={g} href={href({ g })} className={cn("block rounded-lg px-3 py-2.5 text-sm no-underline hover:bg-[var(--v2-region-card)]", g === granularity ? "font-bold text-[var(--accent)]" : "text-[var(--v2-ink)]")}>{t(`explorer.${g}`)}</a>
                    );
                  })}
                  {!isAccount && (
                    <div className="mt-2 border-t border-[var(--v2-border)] px-3 pt-3 pb-1">
                      <p className="m-0 text-sm font-bold">{t("v2.lockGranularityTitle")}</p>
                      <LeadCtaButton source="network-v2-lock-granularity" label={t("v2.lockLeadCta")} variant="text" className="mt-1" />
                    </div>
                  )}
                </div>
              </details>
            </div>
          </div>

          {snapshot ? (
            <>
              <dl className="mt-8 grid grid-cols-2 border-t border-[var(--v2-border)] md:grid-cols-3">
                <div className="min-w-0 p-5 md:p-7">
                  <dt className="text-sm text-[var(--v2-muted)]">{`${t("v2.exTotalReach")} · ${scopeLabel}`}</dt>
                  <dd className="aw-num m-0 mt-2 text-[28px] leading-none font-medium break-words md:text-[36px]">
                    <AnimatedNumber value={snapshot.views} locale={locale} duration={600} />
                  </dd>
                </div>
                <div className="min-w-0 p-5 md:p-7">
                  <dt className="text-sm text-[var(--v2-muted)]">{`${t("v2.exAvgMonth")} · ${scopeLabel}`}</dt>
                  <dd className="aw-num m-0 mt-2 text-[28px] leading-none font-medium break-words md:text-[36px]">
                    {isAccount ? (
                      <>
                        <AnimatedNumber value={snapshot.per_day} locale={locale} duration={600} delay={40} />
                        <span className="text-base text-[var(--v2-muted)]"> {t("explorer.perDaySuffix")}</span>
                      </>
                    ) : (
                      <AnimatedNumber value={snapshot.views} locale={locale} duration={600} delay={40} />
                    )}
                  </dd>
                </div>
                <div className="min-w-0 p-5 md:p-7">
                  <dt className="text-sm text-[var(--v2-muted)]">{`${t("v2.exPeak")} · ${t("common.nationwide")}`}</dt>
                  <dd className="aw-num m-0 mt-2 text-[28px] leading-none font-medium break-words md:text-[36px]">
                    {peak ? (
                      <>
                        <AnimatedNumber value={peak.value} locale={locale} duration={600} delay={80} />
                        <span className="text-base text-[var(--v2-muted)]"> · {periodLabel(peak.period)}</span>
                      </>
                    ) : (
                      "—"
                    )}
                  </dd>
                </div>
              </dl>
              <TrendBars
                ariaLabel={t("v2.exReach")}
                max={chartMax}
                bars={[
                  ...(!isAccount
                    ? [42, 58, 47, 66, 54, 72].map((h, i) => ({
                        period: `blur-${i}`,
                        label: "",
                        title: "",
                        value: h,
                        blurred: true,
                      }))
                    : []),
                  ...chartPoints.map((point) => ({
                    period: point.period,
                    label: periodLabel(point.period),
                    title: `${periodLabel(point.period)} · ${formatInt(point.value, locale)}`,
                    value: point.value,
                  })),
                ]}
              />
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
            </>
          ) : (
            <div className="mt-6">{empty}</div>
          )}
        </div></Reveal>

        {/* Category structure */}
        <Reveal className="mt-16"><div>
          {heading2(t("v2.exCatA"), t("v2.exCatB"))}
          {places && (
            <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">
              {t("v2.exCatSub")} · {selectedProvince ? t("common.nationwide") : scopeLabel} ·{" "}
              {formatBeDate(places.date, locale)}
            </p>
          )}
          {scopedCategories.length > 0 ? (
            <>
              <FlipList className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                {scopedCategories.slice(0, 6).map((cat, index) => (
                  <div
                    key={cat.category}
                    data-flip-key={cat.category}
                    className={cn(
                      "flex min-h-[168px] flex-col justify-between rounded-[24px] p-5 transition-colors duration-500",
                      index === 0 ? "bg-[var(--accent)] text-white" : "bg-[var(--v2-region-card)]"
                    )}
                  >
                    <p className="m-0 text-sm leading-5 font-bold">{cat.category}</p>
                    <div>
                      <p className="aw-num m-0 text-[36px] leading-none font-medium">
                        {classifiedScoped > 0 ? (
                          <AnimatedNumber value={(cat.scoped / classifiedScoped) * 100} format="pct0" locale={locale} delay={index * 35} />
                        ) : (
                          "—"
                        )}
                      </p>
                      <p className={cn("mt-1 mb-0 text-sm", index === 0 ? "text-white/85" : "text-[var(--v2-muted)]")}>
                        {t("v2.exShareOfPlaces")}
                      </p>
                      <p className={cn("aw-num mt-3 mb-0 text-sm font-bold", index === 0 ? "text-white" : "")}>
                        {t("common.places")} · <AnimatedNumber value={cat.scoped} locale={locale} delay={index * 35} />
                      </p>
                    </div>
                  </div>
                ))}
              </FlipList>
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
          <div className="min-w-0">
            {heading2(t("v2.exPartnersA"), t("v2.exPartnersB"))}
            <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">
              {t("v2.exPartnersSub")} · {scopeLabel}
            </p>
            {partners.length > 0 ? (
              <FlipList as="ol" className="mt-6 list-none p-0">
                {partners.map((partner) => (
                  <li
                    key={partner.workspace_id}
                    data-flip-key={partner.workspace_id}
                    className="flex min-h-16 items-center gap-4 border-b border-[var(--v2-border)] py-3"
                  >
                    <span className="aw-num w-7 shrink-0 text-sm text-[var(--v2-muted)]">
                      {String(partner.rank).padStart(2, "0")}
                    </span>
                    {partnerLogos.get(normalizeBrandName(partner.workspace_name)) && (
                      // eslint-disable-next-line @next/next/no-img-element -- Strapi media logo, host from env
                      <img
                        src={partnerLogos.get(normalizeBrandName(partner.workspace_name))}
                        alt=""
                        className="h-8 w-16 shrink-0 object-contain object-left"
                        loading="lazy"
                      />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{partner.workspace_name}</span>
                      <span className="block truncate text-sm text-[var(--v2-muted)]">
                        {partner.business_category ?? "—"} · <AnimatedNumber value={partner.places} locale={locale} /> {t("common.places")}
                      </span>
                    </span>
                    <span className="aw-num hidden text-sm font-bold sm:inline">
                      <AnimatedNumber value={partner.views} locale={locale} />
                    </span>
                    <Segments value={partner.views} max={partnerMax} />
                  </li>
                ))}
              </FlipList>
            ) : (
              <div className="mt-6">{empty}</div>
            )}
          </div>

          <div className="mt-16 min-w-0">
            {heading2(t("v2.exMatrixA"), t("v2.exMatrixB"))}
            {places && (
              <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">
                {t("v2.exMatrixSub")} · {formatBeDate(places.date, locale)}
              </p>
            )}
            {matrixCategories.length > 0 ? (
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[440px] border-separate border-spacing-1 text-sm">
                  <thead>
                    <tr className="text-left text-[var(--v2-muted)]">
                      <th className="py-1 pr-2 font-bold">{t("common.category")}</th>
                      {REGION_CODES.map((code) => (
                        <th key={code} className="px-2 py-1 text-right font-bold">
                          {regionLabel(code)}
                        </th>
                      ))}
                      <th className="py-1 pl-2 text-right font-bold">{t("explorer.matrixTotal")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matrixCategories.map((cat) => (
                      <tr key={cat.category}>
                        <td className="max-w-[180px] py-1 pr-2 font-bold">{cat.category}</td>
                        {REGION_CODES.map((code) => (
                          <td
                            key={code}
                            className="aw-num rounded-md px-2 py-2 text-right font-bold transition-colors duration-[450ms]"
                            style={{
                              backgroundColor: seqColorV2(matrixShare(cat, code), matrixMax),
                              color: seqTextColorV2(matrixShare(cat, code), matrixMax),
                            }}
                          >
                            <AnimatedNumber value={matrixShare(cat, code)} format="pct0" locale={locale} duration={450} />
                          </td>
                        ))}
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
                    ))}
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
                <p className="mt-2 mb-0 flex items-center justify-between text-sm text-[var(--v2-muted)]">
                  <span>{t("v2.exShareLow")}</span>
                  <span>{t("v2.exShareHigh")}</span>
                </p>
              </div>
            ) : (
              <div className="mt-6">{empty}</div>
            )}
          </div>
        </div></Reveal>

        {/* Explore CTA Band (Figma) */}
        <Reveal className="mt-16"><div className="flex flex-col gap-5 rounded-[24px] bg-[var(--v2-region-card)] px-6 py-10 md:flex-row md:items-center md:justify-between md:px-10">
          <div>
            <h2 className="m-0 text-[28px] leading-tight font-medium tracking-tight text-[var(--v2-ink)] md:text-[36px]">{t("v2.exCtaTitle")}</h2>
            <p className="mt-2 mb-0 text-sm text-[var(--v2-muted)]">{t("v2.exLeadSub")}</p>
          </div>
          <LeadCtaButton source="network-v2-explorer" label={t("v2.ctaLead")} />
        </div></Reveal>
      </Section>
      </MotionScope>
    </main>
  );
}
