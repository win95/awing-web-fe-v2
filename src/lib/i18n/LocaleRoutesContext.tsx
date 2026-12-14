"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import type { Locale } from "./config";

type LocalizedPathsMap = Partial<Record<Locale, string>>;

interface LocaleRoutesContextValue {
  localizedPaths: LocalizedPathsMap;
  setLocalizedPaths: (paths: LocalizedPathsMap) => void;
}

const LocaleRoutesContext = createContext<LocaleRoutesContextValue>({
  localizedPaths: {},
  setLocalizedPaths: () => {},
});

export function LocaleRoutesProvider({ children }: { children: React.ReactNode }) {
  const [localizedPaths, setLocalizedPaths] = useState<LocalizedPathsMap>({});

  return (
    <LocaleRoutesContext.Provider value={{ localizedPaths, setLocalizedPaths }}>
      {children}
    </LocaleRoutesContext.Provider>
  );
}

/**
 * Resolve the target URL when switching locales.
 * Uses Strapi `localizations` slug map if set for the current detail page,
 * otherwise falls back to replacing the locale prefix segment.
 */
export function useLocalizedPath() {
  const { localizedPaths } = useContext(LocaleRoutesContext);

  return (targetLocale: Locale, currentPathname: string): string => {
    const mapped = localizedPaths[targetLocale];
    if (mapped) {
      return mapped;
    }

    const segments = currentPathname.split("/");
    if (segments.length > 1) {
      segments[1] = targetLocale;
      return segments.join("/") || `/${targetLocale}`;
    }
    return `/${targetLocale}`;
  };
}

/**
 * Declarative helper rendered by Server Component detail pages to register
 * Strapi localized slugs into client navigation context.
 */
export function SetLocalizedPaths({ paths }: { paths: LocalizedPathsMap }) {
  const { setLocalizedPaths } = useContext(LocaleRoutesContext);

  useEffect(() => {
    setLocalizedPaths(paths);
    return () => setLocalizedPaths({});
  }, [paths, setLocalizedPaths]);

  return null;
}
