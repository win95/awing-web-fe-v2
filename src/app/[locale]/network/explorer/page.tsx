import React from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NetworkExplorerV2 } from "@/components/network/v2/ExplorerV2";
import type { Locale } from "@/lib/i18n/config";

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
  return { title: t("explorerTitle"), description: t("explorerDesc") };
}

export default async function NetworkExplorerPage(props: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <NetworkExplorerV2 {...props} />;
}
