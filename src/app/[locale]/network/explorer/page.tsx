import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/Badge";
import { Section } from "@/components/ui/Section";
import { CsvDownload } from "@/components/network/CsvDownload";
import { UnlockButton } from "@/components/lead/LeadDialog";
import { EmptySection, NetworkSubNav, Panel, PillLink, ReachBar } from "@/components/network/parts";
import type { Locale } from "@/lib/i18n/config";
import {
  getPartnersTop,
  getPlacesByCategoryMien,
  getProvincesTop,
  getSnapshot,
  getTimeseries,
} from "@/lib/network/server";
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

function toLocale(value: string): Locale {
  return value === "en" || value === "id" ? value : "vi";
}

type Granularity = "day" | "week" | "month" | "minute";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: toLocale(locale), namespace: "network.meta" });
  return { title: t("explorerTitle"), description: t("explorerDesc") };
}

export default async function NetworkExplorerPage({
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
  const region = parseRegion(query.region);
  const provinceCode = parseProvinceCode(query.province);
  const granularity: Granularity =
    query.g === "week" || query.g === "month" || query.g === "minute" ? query.g : "day";

  const [snapshot, provincesTop, partnersTop, timeseries, places] = await Promise.all([
    getSnapshot({ region: region ?? undefined, province: provinceCode ?? undefined }),
    getProvincesTop(),
    getPartnersTop({ region: region ?? undefined, province: provinceCode ?? undefined }),
    getTimeseries(granularity === "minute" ? "day" : granularity),
    getPlacesByCategoryMien(),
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
  const empty = <EmptySection title={t("common.emptyTitle")} description={t("common.emptyDesc")} />;

  const href = (patch: Partial<Record<"region" | "province" | "g", string | null>>) => {
    const next = new URLSearchParams();
    const state = { region, province: provinceCode, g: granularity, ...patch };
    if (state.region) next.set("region", state.region);
    if (state.province) next.set("province", state.province);
    if (state.g && state.g !== "day") next.set("g", state.g);
    const qs = next.toString();
    return `/${locale}/network/explorer${qs ? `?${qs}` : ""}`;
  };

  // Trend is nationwide (region/province daily series are not available from BE).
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

  const provinceCsvRows = shownProvinces.map((p) => [
    p.rank,
    p.province_name,
    p.mien,
    p.views,
    p.places,
    p.partners,
  ]);
  const partnerCsvRows = partners.map((p) => [
    p.rank,
    p.workspace_name,
    p.business_category ?? "",
    p.views,
    p.places,
  ]);

  return (
    <main id="main-content" data-product="network" className="aw-page flex flex-1 flex-col">
      <NetworkSubNav
        locale={locale}
        active="explorer"
        overviewLabel={t("subnav.overview")}
        explorerLabel={t("subnav.explorer")}
      />

      <div className="sticky top-14 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur xl:top-[72px]">
        <div className="aw-container flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
          <span className="text-sm font-bold">{t("explorer.regionLabel")}</span>
          <div className="order-3 flex w-full min-w-0 gap-2 overflow-x-auto pb-1 sm:order-none sm:w-auto sm:flex-1">
            <PillLink href={href({ region: null, province: null })} active={!region && !selectedProvince}>
              {t("common.nationwide")}
            </PillLink>
            {REGION_CODES.map((code) => (
              <PillLink
                key={code}
                href={href({ region: code, province: null })}
                active={region === code && !selectedProvince}
              >
                {regionLabel(code)}
              </PillLink>
            ))}
          </div>
          {asOfDate && (
            <span className="hidden text-sm text-[var(--ink-muted)] sm:inline">
              {t("common.updated", { date: formatBeDate(asOfDate, locale) })}
            </span>
          )}
          <CsvDownload
            filename="awing-network-provinces.csv"
            label={t("common.downloadCsv")}
            headers={[
              t("common.rank"),
              t("common.province"),
              t("explorer.regionLabel"),
              t("common.reach"),
              t("common.places"),
              t("common.partners"),
            ]}
            rows={provinceCsvRows}
          />
        </div>
      </div>

      <Section className="py-8 md:py-10">
        <p className="aw-eyebrow m-0">{scopeLabel}</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="aw-h1 m-0">{t("explorer.title", { scope: scopeLabel })}</h1>
          {asOfDate && (
            <Badge tone="product">
              {t("explorer.badge", {
                tier: t("common.guest"),
                date: formatBeDate(asOfDate, locale),
              })}
            </Badge>
          )}
        </div>

        <Panel className="mt-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="aw-h3 m-0">{t("explorer.reachTitle")}</h2>
              {timeseries && (
                <p className="mt-1 mb-0 text-sm text-[var(--ink-muted)]">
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
                <PillLink key={g} href={href({ g })} active={granularity === g}>
                  {t(`explorer.${g}`)}
                </PillLink>
              ))}
            </div>
          </div>

          {snapshot && points.length > 0 ? (
            <>
              <dl className="mt-6 grid grid-cols-2 gap-6 md:grid-cols-3">
                <div className="min-w-0">
                  <dt className="text-sm font-bold text-[var(--ink-muted)]">
                    {t("explorer.totalReach")} · {scopeLabel}
                  </dt>
                  <dd className="aw-num m-0 mt-1 text-[32px] leading-10 font-extrabold break-words">
                    {formatCompact(snapshot.views, locale)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-sm font-bold text-[var(--ink-muted)]">
                    {t("explorer.average")} · {scopeLabel}
                  </dt>
                  <dd className="aw-num m-0 mt-1 text-[32px] leading-10 font-extrabold break-words">
                    {granularity === "minute"
                      ? t("explorer.avgPerMinute", {
                          value: formatInt(snapshot.per_minute, locale),
                        })
                      : t("explorer.avgPerDay", {
                          value: formatCompact(snapshot.per_day, locale),
                        })}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-sm font-bold text-[var(--ink-muted)]">
                    {t("explorer.peak")} · {t("common.nationwide")}
                  </dt>
                  <dd className="aw-num m-0 mt-1 text-[32px] leading-10 font-extrabold break-words">
                    {peak
                      ? `${formatCompact(peak.value, locale)} · ${periodLabel(peak.period)}`
                      : "—"}
                  </dd>
                </div>
              </dl>

              <div
                className="mt-8 flex h-52 items-end gap-1 border-b border-[var(--border)] md:gap-1.5"
                role="img"
                aria-label={t("explorer.reachTitle")}
              >
                {chartPoints.map((point) => (
                  <div
                    key={point.period}
                    title={`${periodLabel(point.period)} · ${formatInt(point.value, locale)}`}
                    className="flex h-full min-w-0 flex-1 items-end"
                  >
                    <div
                      className={cn(
                        "w-full rounded-t",
                        point.value > 0 ? "bg-[var(--accent)]" : "bg-[var(--border-strong)]"
                      )}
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
                <span>
                  {chartPoints.length > 2
                    ? periodLabel(chartPoints[Math.floor(chartPoints.length / 2)].period)
                    : ""}
                </span>
                <span>
                  {chartPoints.length > 0
                    ? periodLabel(chartPoints[chartPoints.length - 1].period)
                    : ""}
                </span>
              </div>
              {granularity === "minute" && (
                <p className="mt-4 mb-0 text-sm text-[var(--ink-muted)]">{t("explorer.minuteNote")}</p>
              )}
              {(region || selectedProvince) && (
                <p className="mt-2 mb-0 text-sm text-[var(--ink-muted)]">
                  {t("explorer.trendNationwideNote")}
                </p>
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
        </Panel>

        <div className="mt-10">
          <h2 className="aw-h3 m-0">{t("explorer.categoriesTitle")}</h2>
          {places && (
            <p className="mt-1 mb-0 text-sm text-[var(--ink-muted)]">
              {t("explorer.categoriesSub", {
                scope: selectedProvince ? t("common.nationwide") : scopeLabel,
                date: formatBeDate(places.date, locale),
              })}
            </p>
          )}
          {scopedCategories.length > 0 ? (
            <>
              <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                {scopedCategories.slice(0, 6).map((cat) => (
                  <Panel key={cat.category} className="p-4 md:p-4">
                    <p className="m-0 min-h-10 text-sm leading-5 font-bold">{cat.category}</p>
                    <p className="aw-num mt-3 mb-0 text-2xl font-extrabold">
                      {formatInt(cat.scoped, locale)}
                    </p>
                    <p className="aw-num mt-1 mb-0 text-sm text-[var(--ink-muted)]">
                      {t("common.places")} ·{" "}
                      {classifiedScoped > 0
                        ? formatPct((cat.scoped / classifiedScoped) * 100, locale)
                        : "—"}
                    </p>
                  </Panel>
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
            <div className="mt-5">{empty}</div>
          )}
        </div>

        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_520px]">
          <Panel className="min-w-0">
            <h2 className="aw-h3 m-0">{t("explorer.partnersTitle")}</h2>
            <p className="mt-1 mb-0 text-sm text-[var(--ink-muted)]">
              {t("explorer.partnersSub", { scope: scopeLabel })}
            </p>
            {partners.length > 0 ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse text-[15px]">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-left text-sm text-[var(--ink-muted)]">
                      <th className="py-2 pr-3 font-bold">{t("common.rank")}</th>
                      <th className="py-2 pr-3 font-bold">{t("common.partner")}</th>
                      <th className="py-2 pr-3 font-bold">{t("common.category")}</th>
                      <th className="py-2 pr-3 font-bold">{t("common.reach")}</th>
                      <th className="py-2 text-right font-bold">{t("common.places")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {partners.map((partner) => (
                      <tr key={partner.workspace_id} className="border-b border-[var(--border)]">
                        <td className="aw-num py-2.5 pr-3 text-[var(--ink-muted)]">{partner.rank}</td>
                        <td className="py-2.5 pr-3 font-bold whitespace-nowrap">
                          {partner.workspace_name}
                        </td>
                        <td className="py-2.5 pr-3 whitespace-nowrap text-[var(--ink-muted)]">
                          {partner.business_category ?? "—"}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="flex items-center gap-3">
                            <ReachBar value={partner.views} max={partnerMax} />
                            <span className="aw-num font-bold whitespace-nowrap">
                              {formatCompact(partner.views, locale)}
                            </span>
                          </span>
                        </td>
                        <td className="aw-num py-2.5 text-right">
                          {formatInt(partner.places, locale)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-5">{empty}</div>
            )}
          </Panel>

          <Panel className="min-w-0">
            <h2 className="aw-h3 m-0">{t("explorer.matrixTitle")}</h2>
            {places && (
              <p className="mt-1 mb-0 text-sm text-[var(--ink-muted)]">
                {t("explorer.matrixSub", { date: formatBeDate(places.date, locale) })}
              </p>
            )}
            {matrixCategories.length > 0 ? (
              <div className="mt-4 overflow-x-auto">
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
                    <tr className="border-t border-[var(--border)]">
                      <td className="py-2 pr-2 font-extrabold">{t("explorer.matrixTotal")}</td>
                      {REGION_CODES.map((code) => (
                        <td key={code} className="aw-num px-2 py-2 text-right font-extrabold">
                          {formatInt(
                            matrixCategories.reduce((sum, cat) => sum + cat.byMien[code], 0),
                            locale
                          )}
                        </td>
                      ))}
                      <td className="aw-num py-2 pl-2 text-right font-extrabold">
                        {formatInt(
                          matrixCategories.reduce((sum, cat) => sum + cat.places, 0),
                          locale
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-5">{empty}</div>
            )}
          </Panel>
        </div>

        <div className="mt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="aw-h3 m-0">{t("explorer.provincesTitle", { scope: scopeLabel })}</h2>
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
            <div className="mt-4 overflow-x-auto">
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
                        province.province_code === selectedProvince?.province_code &&
                          "bg-[var(--accent-subtle)]"
                      )}
                    >
                      <td className="aw-num py-2.5 pr-3 text-[var(--ink-muted)]">{province.rank}</td>
                      <td className="py-2.5 pr-3 font-bold whitespace-nowrap">
                        <Link
                          href={href({ province: province.province_code, region: null })}
                          className="text-[var(--ink)] no-underline hover:text-[var(--link)] hover:underline"
                        >
                          {provinceLabel(province.province_name, locale)}
                        </Link>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="flex items-center gap-3">
                          <ReachBar value={province.views} max={provinceMax} />
                          <span className="aw-num font-bold whitespace-nowrap">
                            {formatCompact(province.views, locale)}
                          </span>
                        </span>
                      </td>
                      <td className="aw-num py-2.5 pr-3 text-right">
                        {formatInt(province.places, locale)}
                      </td>
                      <td className="aw-num py-2.5 pr-3 text-right">
                        {formatInt(province.partners, locale)}
                      </td>
                      <td className="aw-num py-2.5 text-right">
                        {shownViews > 0 ? formatPct((province.views / shownViews) * 100, locale) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-5">{empty}</div>
          )}
        </div>

        <div className="mt-10 flex flex-col gap-4 rounded-2xl bg-[var(--surface-subtle)] px-6 py-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="aw-h4 m-0">{t("explorer.downloadTitle")}</h2>
            <p className="mt-1 mb-0 text-sm text-[var(--ink-muted)]">{t("explorer.downloadSub")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <UnlockButton source="network-explorer-download" />
            <CsvDownload
              filename="awing-network-provinces.csv"
              label={t("explorer.downloadProvinces")}
              headers={[
                t("common.rank"),
                t("common.province"),
                t("explorer.regionLabel"),
                t("common.reach"),
                t("common.places"),
                t("common.partners"),
              ]}
              rows={provinceCsvRows}
            />
            <CsvDownload
              filename="awing-network-partners.csv"
              label={t("explorer.downloadPartners")}
              headers={[
                t("common.rank"),
                t("common.partner"),
                t("common.category"),
                t("common.reach"),
                t("common.places"),
              ]}
              rows={partnerCsvRows}
            />
          </div>
        </div>

        <Panel id="methodology" className="mt-6 scroll-mt-36">
          <h2 className="aw-h3 m-0">{t("methodology.title")}</h2>
          <div className="mt-4 grid gap-6 md:grid-cols-3">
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
        </Panel>
      </Section>
    </main>
  );
}
