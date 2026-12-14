"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Globe, X, ArrowRight } from "lucide-react";
import { MARKETS, type Locale, type Market } from "@/lib/i18n/config";
import { useLocalizedPath } from "@/lib/i18n/LocaleRoutesContext";

export interface LanguageBannerProps {
  currentLocale: Locale;
  currentMarket: Market;
}

export function LanguageBanner({ currentLocale, currentMarket }: LanguageBannerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const tBanner = useTranslations("banner");
  const getLocalizedPath = useLocalizedPath();

  const [isVisible, setIsVisible] = useState(false);
  const [suggestedLocale, setSuggestedLocale] = useState<Locale>("vi");

  useEffect(() => {
    const timer = setTimeout(() => {
      const isDismissed = localStorage.getItem("aw_lang_banner_dismissed");
      if (isDismissed) return;

      const browserLang = navigator.language.slice(0, 2).toLowerCase();

      if (browserLang === "vi" && currentLocale !== "vi") {
        setSuggestedLocale("vi");
        setIsVisible(true);
      } else if (browserLang === "en" && currentLocale !== "en" && currentMarket !== "VN") {
        setSuggestedLocale("en");
        setIsVisible(true);
      } else if (browserLang === "id" && currentLocale !== "id") {
        setSuggestedLocale("id");
        setIsVisible(true);
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [currentLocale, currentMarket]);

  const handleDismiss = () => {
    setIsVisible(false);
    localStorage.setItem("aw_lang_banner_dismissed", "true");
  };

  const handleSwitch = () => {
    handleDismiss();
    const targetUrl = getLocalizedPath(suggestedLocale, pathname);
    router.push(targetUrl);
  };

  if (!isVisible) return null;

  const marketInfo = MARKETS[currentMarket] || MARKETS.VN;

  return (
    <div className="relative isolate z-40 flex items-center justify-between gap-x-6 bg-neutral-900 px-6 py-2.5 text-white sm:px-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm leading-6">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-red-500" />
          <strong className="font-semibold">
            {tBanner("suggestionTitle", { market: marketInfo.name })}
          </strong>
        </div>
        <p className="text-neutral-300">{tBanner("suggestionDesc", { market: marketInfo.name })}</p>
        <button
          onClick={handleSwitch}
          className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white shadow-sm hover:bg-red-700"
        >
          {tBanner("switchBtn")} ({suggestedLocale.toUpperCase()})
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        className="-m-1.5 p-1.5 text-neutral-400 hover:text-white"
        aria-label={tBanner("dismissBtn")}
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
