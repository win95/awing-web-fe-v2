import React from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { ToastProvider } from "@/components/ui/Toast";
import { LocaleRoutesProvider } from "@/lib/i18n/LocaleRoutesContext";
import { UnlockProvider } from "@/lib/unlock/UnlockContext";
import { LeadDialogProvider } from "@/components/lead/v1/LeadDialog";
import { LeadDialogProviderV2 } from "@/components/lead/v2/LeadDialogV2";
import { getNetworkVersion } from "@/lib/network/version";
import { Header } from "@/components/common/Header";
import { Footer } from "@/components/common/Footer";
import { LanguageBanner } from "@/components/common/LanguageBanner";
import { SupportFab } from "@/components/common/SupportFab";
import { headers } from "next/headers";
import { getAuthState } from "@/lib/auth/temp-session";
import { resolveMarketFromHost, type Locale, type Market } from "@/lib/i18n/config";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const messages = await getMessages({ locale });

  const headersList = await headers();
  const host = headersList.get("host") || "";
  const marketConfig = resolveMarketFromHost(host);
  const market = (headersList.get("x-market") as Market) || marketConfig.code;
  const auth = await getAuthState();
  const LeadProvider = getNetworkVersion() === "v2" ? LeadDialogProviderV2 : LeadDialogProvider;

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <LocaleRoutesProvider>
        <UnlockProvider>
          <LeadProvider>
          <ToastProvider>
            <LanguageBanner currentLocale={locale as Locale} currentMarket={market} />
            <Header locale={locale as Locale} market={market} authTier={auth.tier} authEmail={auth.email} tempLoginEnabled={auth.tempEnabled} />
            <div className="flex flex-1 flex-col">{children}</div>
            <Footer locale={locale as Locale} />
            <SupportFab locale={locale as Locale} />
          </ToastProvider>
          </LeadProvider>
        </UnlockProvider>
      </LocaleRoutesProvider>
    </NextIntlClientProvider>
  );
}
