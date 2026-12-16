import React from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NetworkExplorerV1 } from "@/components/network/v1/ExplorerV1";
import { NetworkExplorerV2 } from "@/components/network/v2/ExplorerV2";
import { getNetworkVersion } from "@/lib/network/version";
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

// Same route for both versions; NETWORK_VERSION config picks the implementation.
export default async function NetworkExplorerPage(props: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return getNetworkVersion() === "v2" ? (
    <NetworkExplorerV2 {...props} />
  ) : (
    <NetworkExplorerV1 {...props} />
  );
}
