import React from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowUpRight } from "lucide-react";
import { Section } from "@/components/ui/Section";
import { LeadCtaButton } from "@/components/lead/v2/LeadDialogV2";
import { CsvDownloadV2 } from "./CsvDownloadV2";
import { Segments, V2Empty, V2Pill, V2Tabs } from "./parts";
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
  formatCompact,
  formatInt,
  formatPct,
  parseProvinceCode,
  parseRegion,
  provinceLabel,
  seqColor,
  seqTextColor,
  weekendLiftPct,
  REGION_CODES,
  REGION_MIEN,
  type RegionCode,
} from "@/lib/network/shared";
import { cn } from "@/lib/utils";

// Website 2.0 has no Explorer page; v2 Explorer is built from User flows
// 02 "Khám phá thị trường" (sticky tabs, filter region -> province -> time,
// guest sees rounded numbers + relative shares) in the Tổng quan v2 visual
// language. Same data layer and deep links as v1.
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
  const region = parseRegion(query.region);
  const provinceCode = parseProvinceCode(query.province);
  const granularity: Granularity =
    query.g === "week" || query.g === "month" || query.g === "minute" ? query.g : "day";

  const [snapshot, provincesTop, partnersTop, timeseries, places, partnerLogos] = await Promise.all([
    getSnapshot({ region: region ?? undefined, province: provinceCode ?? undefined }),
    getProvincesTop(),
    getPartnersTop({ region: region ?? undefined, province: provinceCode ?? undefined }),
    getTimeseries(granularity === "minute" ? "day" : granularity),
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

  const href = (patch: Partial<Record<"region" | "province" | "g", string | null>>) => {
    const next = new URLSearchParams();
    const state = { region, province: provinceCode, g: granularity, ...patch };
    if (state.region) next.set("region", state.region);
    if (state.province) next.set("province", state.province);
    if (state.g && state.g !== "day") next.set("g", state.g);
    const qs = next.toString();
    return `/${locale}/network/explorer${qs ? `?${qs}` : ""}`;
  };

  const points = timeseries?.points ?? [];
  const chartPoints = points.map((point) => ({
    period: point.period,
    value: granularity === "minute" ? point.value / 1440 : point.value,
  }));
  const chartMax = Math.max(0, ...chartPoints.map((p) => p.value));
  const peak = chartPoints.reduce<(typeof chartPoints)[number] | null>(
    (best, point) => (best == null || point.value > best.value ? point : best),
    null
  );
  const lift = granularity === "day" || granularity === "minute" ? weekendLiftPct(points) : null;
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
  const matrixMax = Math.max(
    0,
    ...matrixCategories.flatMap((cat) => REGION_CODES.map((code) => cat.byMien[code]))
  );

  const partners = partnersTop?.partners ?? [];
  const partnerMax = Math.max(0, ...partners.map((p) => p.views));
  const shownProvinces = region
    ? provinces.filter((p) => p.mien === REGION_MIEN[region])
    : provinces;
  const provinceMax = Math.max(0, ...shownProvinces.map((p) => p.views));
  const shownViews = shownProvinces.reduce((sum, p) => sum + p.views, 0);

  const provinceCsvRows = shownProvinces.map((p) => [p.rank, p.province_name, p.mien, p.views, p.places, p.partners]);
  const partnerCsvRows = partners.map((p) => [p.rank, p.workspace_name, p.business_category ?? "", p.views, p.places]);

  const heading = (text: string) => (
    <h2 className="m-0 text-[28px] leading-tight font-medium tracking-tight md:text-[36px]">{text}</h2>
  );

  return (
    <main id="main-content" data-product="network" data-version="v2" className="flex flex-1 flex-col bg-[var(--surface)]">
      <V2Tabs locale={locale} active="explorer" overviewLabel={t("v2.tabsOverview")} explorerLabel={t("v2.tabsExplore")} />

      {/* Sticky filter bar: region -> province -> time (User flow 02) */}
      <div className="sticky top-14 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur xl:top-[72px]">
        <div className="aw-container flex flex-wrap items-center gap-x-5 gap-y-2 py-3">
          <span className="text-sm font-bold">{t("v2.filterRegion")}</span>
          <div className="order-3 flex w-full min-w-0 gap-2 overflow-x-auto pb-1 sm:order-none sm:w-auto sm:flex-1">
            <V2Pill href={href({ region: null, province: null })} active={!region && !selectedProvince}>
              {t("common.nationwide")}
            </V2Pill>
            {REGION_CODES.map((code) => (
              <V2Pill key={code} href={href({ region: code, province: null })} active={region === code && !selectedProvince}>
                {regionLabel(code)}
              </V2Pill>
            ))}
          </div>
          {asOfDate && (
            <span className="hidden text-sm text-[var(--ink-muted)] sm:inline">
              {t("common.updated", { date: formatBeDate(asOfDate, locale) })}
            </span>
          )}
          <CsvDownloadV2
            filename="awing-network-provinces.csv"
            label={t("common.downloadCsv")}
            headers={[t("common.rank"), t("common.province"), t("v2.filterRegion"), t("common.reach"), t("common.places"), t("common.partners")]}
            rows={provinceCsvRows}
          />
        </div>
      </div>

      <Section className="py-10 md:py-14">
        <p className="m-0 text-sm font-bold text-[var(--accent)]">{scopeLabel}</p>
        <h1 className="mt-2 mb-0 text-[38px] leading-tight font-medium tracking-tight md:text-[52px]">
          {t("v2.exTitle")}
        </h1>
        <p className="mt-3 mb-0 max-w-2xl text-base text-[var(--ink-muted)]">{t("v2.exSub")}</p>

        {/* Reach over time */}
        <div className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              {heading(t("v2.exReach"))}
              {timeseries && (
                <p className="mt-2 mb-0 text-sm text-[var(--ink-muted)]">
                  {t("explorer.reachSub", {
                    from: formatBeDate(timeseries.from, locale),
                    to: formatBeDate(timeseries.to, locale),
                    scope: t("common.nationwide"),
                  })}
                </p>
              )}
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {(["day", "week", "month", "minute"] as Granularity[]).map((g) => (
                <V2Pill key={g} href={href({ g })} active={granularity === g}>
                  {t(`explorer.${g}`)}
                </V2Pill>
              ))}
            </div>
          </div>

          {snapshot && points.length > 0 ? (
            <>
              <dl className="mt-8 grid grid-cols-2 border-t border-[var(--border)] md:grid-cols-3">
                {[
                  [`${t("explorer.totalReach")} · ${scopeLabel}`, formatCompact(snapshot.views, locale)],
                  [
                    `${t("explorer.average")} · ${scopeLabel}`,
                    granularity === "minute"
                      ? t("explorer.avgPerMinute", { value: formatInt(snapshot.per_minute, locale) })
                      : t("explorer.avgPerDay", { value: formatCompact(snapshot.per_day, locale) }),
                  ],
                  [
                    `${t("explorer.peak")} · ${t("common.nationwide")}`,
                    peak ? `${formatCompact(peak.value, locale)} · ${periodLabel(peak.period)}` : "—",
                  ],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0 p-5 md:p-7">
                    <dt className="text-sm text-[var(--ink-muted)]">{label}</dt>
                    <dd className="aw-num m-0 mt-2 text-[28px] leading-none font-medium break-words md:text-[36px]">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <div
                className="mt-4 flex h-52 items-end gap-1 border-b border-[var(--border)] md:gap-1.5"
                role="img"
                aria-label={t("v2.exReach")}
              >
                {chartPoints.map((point) => (
                  <div
                    key={point.period}
                    title={`${periodLabel(point.period)} · ${formatInt(point.value, locale)}`}
                    className="flex h-full min-w-0 flex-1 items-end"
                  >
                    <div
                      className={cn("w-full rounded-t", point.value > 0 ? "bg-[var(--accent)]" : "bg-[var(--border-strong)]")}
                      style={{
                        height:
                          point.value > 0 && chartMax > 0
                            ? `${Math.max(2, (point.value / chartMax) * 100)}%`
                            : "3px",
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="aw-num mt-2 flex justify-between text-xs text-[var(--ink-muted)]">
                <span>{chartPoints[0] ? periodLabel(chartPoints[0].period) : ""}</span>
                <span>{chartPoints.length > 2 ? periodLabel(chartPoints[Math.floor(chartPoints.length / 2)].period) : ""}</span>
                <span>{chartPoints.length > 0 ? periodLabel(chartPoints[chartPoints.length - 1].period) : ""}</span>
              </div>
              {granularity === "minute" && (
                <p className="mt-4 mb-0 text-sm text-[var(--ink-muted)]">{t("explorer.minuteNote")}</p>
              )}
              {(region || selectedProvince) && (
                <p className="mt-2 mb-0 text-sm text-[var(--ink-muted)]">{t("explorer.trendNationwideNote")}</p>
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
        </div>

        {/* Category structure */}
        <div className="mt-16">
          {heading(t("v2.exCategories"))}
          {places && (
            <p className="mt-2 mb-0 text-sm text-[var(--ink-muted)]">
              {t("explorer.categoriesSub", {
                scope: selectedProvince ? t("common.nationwide") : scopeLabel,
                date: formatBeDate(places.date, locale),
              })}
            </p>
          )}
          {scopedCategories.length > 0 ? (
            <>
              <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                {scopedCategories.slice(0, 6).map((cat, index) => (
                  <div
                    key={cat.category}
                    className={cn(
                      "flex min-h-[168px] flex-col justify-between rounded-3xl p-5",
                      index === 0 ? "bg-[var(--accent)] text-white" : "bg-[#fdf3f2]"
                    )}
                  >
                    <p className="m-0 text-sm leading-5 font-bold">{cat.category}</p>
                    <div>
                      <p className="aw-num m-0 text-[28px] leading-none font-medium">
                        {formatInt(cat.scoped, locale)}
                      </p>
                      <p className={cn("aw-num mt-2 mb-0 text-sm", index === 0 ? "text-white/85" : "text-[var(--ink-muted)]")}>
                        {t("common.places")} ·{" "}
                        {classifiedScoped > 0 ? formatPct((cat.scoped / classifiedScoped) * 100, locale) : "—"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 mb-0 text-sm text-[var(--ink-muted)]">
                {t("explorer.categoryNote", {
                  total: formatInt(classifiedScoped, locale),
                  unclassified: formatInt(unclassifiedScoped, locale),
                })}
              </p>
            </>
          ) : (
            <div className="mt-6">{empty}</div>
          )}
        </div>

        {/* Partners + matrix */}
        <div className="mt-16 grid grid-cols-[minmax(0,1fr)] items-start gap-10 xl:grid-cols-[minmax(0,1fr)_520px]">
          <div className="min-w-0">
            {heading(t("v2.exPartners"))}
            <p className="mt-2 mb-0 text-sm text-[var(--ink-muted)]">
              {t("explorer.partnersSub", { scope: scopeLabel })}
            </p>
            {partners.length > 0 ? (
              <ol className="mt-6 list-none p-0">
                {partners.map((partner) => (
                  <li
                    key={partner.workspace_id}
                    className="flex min-h-16 items-center gap-4 border-b border-[var(--border)] py-3"
                  >
                    <span className="aw-num w-7 shrink-0 text-sm text-[var(--ink-muted)]">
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
                      <span className="block truncate text-sm text-[var(--ink-muted)]">
                        {partner.business_category ?? "—"} · {formatInt(partner.places, locale)} {t("common.places")}
                      </span>
                    </span>
                    <span className="aw-num hidden text-sm font-bold sm:inline">
                      {formatCompact(partner.views, locale)}
                    </span>
                    <Segments value={partner.views} max={partnerMax} />
                  </li>
                ))}
              </ol>
            ) : (
              <div className="mt-6">{empty}</div>
            )}
          </div>

          <div className="min-w-0">
            {heading(t("v2.exMatrix"))}
            {places && (
              <p className="mt-2 mb-0 text-sm text-[var(--ink-muted)]">
                {t("explorer.matrixSub", { date: formatBeDate(places.date, locale) })}
              </p>
            )}
            {matrixCategories.length > 0 ? (
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[440px] border-separate border-spacing-1 text-sm">
                  <thead>
                    <tr className="text-left text-[var(--ink-muted)]">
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
                            className="aw-num rounded-md px-2 py-2 text-right font-bold"
                            style={{
                              backgroundColor: seqColor(cat.byMien[code], matrixMax),
                              color: seqTextColor(cat.byMien[code], matrixMax),
                            }}
                          >
                            {formatInt(cat.byMien[code], locale)}
                          </td>
                        ))}
                        <td className="aw-num py-2 pl-2 text-right font-extrabold">
                          {formatInt(cat.places, locale)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-6">{empty}</div>
            )}
          </div>
        </div>

        {/* Provinces */}
        <div className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-3">
            {heading(`${t("v2.exProvinces")} · ${scopeLabel}`)}
            {provincesTop && (
              <span className="text-sm text-[var(--ink-muted)]">
                {t("explorer.provincesMeta", {
                  count: shownProvinces.length,
                  from: formatBeDate(provincesTop.from, locale),
                  to: formatBeDate(provincesTop.to, locale),
                })}
              </span>
            )}
          </div>
          {shownProvinces.length > 0 ? (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--border)] text-left text-sm text-[var(--ink-muted)]">
                    <th className="py-2 pr-3 font-bold">{t("common.rank")}</th>
                    <th className="py-2 pr-3 font-bold">{t("common.province")}</th>
                    <th className="py-2 pr-3 font-bold">{t("common.reach")}</th>
                    <th className="py-2 pr-3 text-right font-bold">{t("common.places")}</th>
                    <th className="py-2 pr-3 text-right font-bold">{t("common.partners")}</th>
                    <th className="py-2 text-right font-bold">{t("common.share")}</th>
                  </tr>
                </thead>
                <tbody>
                  {shownProvinces.map((province) => (
                    <tr
                      key={province.province_code}
                      className={cn(
                        "border-b border-[var(--border)]",
                        province.province_code === selectedProvince?.province_code && "bg-[#fdf3f2]"
                      )}
                    >
                      <td className="aw-num py-3 pr-3 text-[var(--ink-muted)]">
                        {String(province.rank).padStart(2, "0")}
                      </td>
                      <td className="py-3 pr-3 font-medium whitespace-nowrap">
                        <Link
                          href={href({ province: province.province_code, region: null })}
                          className="inline-flex items-center gap-1 text-[var(--ink)] no-underline hover:text-[var(--accent)]"
                        >
                          {provinceLabel(province.province_name, locale)}
                          <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                        </Link>
                      </td>
                      <td className="py-3 pr-3">
                        <span className="flex items-center gap-3">
                          <Segments value={province.views} max={provinceMax} />
                          <span className="aw-num font-bold whitespace-nowrap">
                            {formatCompact(province.views, locale)}
                          </span>
                        </span>
                      </td>
                      <td className="aw-num py-3 pr-3 text-right">{formatInt(province.places, locale)}</td>
                      <td className="aw-num py-3 pr-3 text-right">{formatInt(province.partners, locale)}</td>
                      <td className="aw-num py-3 text-right">
                        {shownViews > 0 ? formatPct((province.views / shownViews) * 100, locale) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-6">{empty}</div>
          )}
        </div>

        {/* Lead + CSV */}
        <div className="mt-14 flex flex-col gap-5 rounded-3xl bg-[#fdf3f2] px-6 py-8 md:flex-row md:items-center md:justify-between md:px-10">
          <div>
            <h2 className="m-0 text-2xl font-medium">{t("v2.exLeadTitle")}</h2>
            <p className="mt-1 mb-0 text-sm text-[var(--ink-muted)]">{t("v2.exLeadSub")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <LeadCtaButton source="network-v2-explorer" label={t("v2.ctaLead")} />
            <CsvDownloadV2
              filename="awing-network-provinces.csv"
              label={t("explorer.downloadProvinces")}
              headers={[t("common.rank"), t("common.province"), t("v2.filterRegion"), t("common.reach"), t("common.places"), t("common.partners")]}
              rows={provinceCsvRows}
            />
            <CsvDownloadV2
              filename="awing-network-partners.csv"
              label={t("explorer.downloadPartners")}
              headers={[t("common.rank"), t("common.partner"), t("common.category"), t("common.reach"), t("common.places")]}
              rows={partnerCsvRows}
            />
          </div>
        </div>

        {/* Methodology */}
        <div id="methodology" className="mt-10 scroll-mt-36 rounded-3xl border border-[var(--border)] p-6 md:p-10">
          {heading(t("v2.exMethodology"))}
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {(
              [
                ["methodology.reachTitle", "methodology.reach"],
                ["methodology.placesTitle", "methodology.places"],
                ["methodology.minuteTitle", "methodology.minute"],
              ] as const
            ).map(([titleKey, bodyKey]) => (
              <p key={titleKey} className="m-0 text-[15px] leading-6 text-[var(--ink-muted)]">
                <strong className="text-[var(--ink)]">{t(titleKey)}</strong> {t(bodyKey)}
              </p>
            ))}
          </div>
        </div>
      </Section>
    </main>
  );
}
