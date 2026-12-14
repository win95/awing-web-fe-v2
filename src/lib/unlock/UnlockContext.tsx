"use client";

import React, { createContext, useContext, useCallback, useSyncExternalStore } from "react";

export type UnlockTier = "none" | "lead" | "industry" | "region" | "account";

export interface WebsiteAccountState {
  tier: UnlockTier;
  email?: string;
  fullName?: string;
  company?: string;
  phone?: string;
  industry?: string;
  regions?: string[];
  savedViews: Array<{
    id: string;
    title: string;
    filtersLabel: string;
    href: string;
    savedAt: string;
  }>;
}

const DEFAULT_STATE: WebsiteAccountState = {
  tier: "none",
  savedViews: [
    {
      id: "view-fmcg",
      title: "FMCG · logins by venue type",
      filtersLabel: "Explorer · 90 ngày · Toàn quốc",
      href: "/network/explorer?region=all",
      savedAt: "28/11/2026",
    },
    {
      id: "view-hcm",
      title: "TP. Hồ Chí Minh hexagon heatmap",
      filtersLabel: "Overview · Siêu thị & Trung tâm thương mại",
      href: "/network",
      savedAt: "25/11/2026",
    },
  ],
};

const STORAGE_KEY = "awing_website_account_v1";

const TIER_RANK: Record<UnlockTier, number> = {
  none: 0,
  lead: 1,
  industry: 2,
  region: 3,
  account: 4,
};

let listeners: Array<() => void> = [];
let cachedRaw: string | null = null;
let cachedParsed: WebsiteAccountState = DEFAULT_STATE;

function readStateFromStorage(): WebsiteAccountState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    const parsed = JSON.parse(raw) as Partial<WebsiteAccountState>;
    cachedParsed = {
      ...DEFAULT_STATE,
      ...parsed,
      savedViews: Array.isArray(parsed.savedViews) ? parsed.savedViews : DEFAULT_STATE.savedViews,
    };
    return cachedParsed;
  } catch {
    return DEFAULT_STATE;
  }
}

function writeStateToStorage(next: WebsiteAccountState): void {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(next);
    cachedRaw = raw;
    cachedParsed = next;
    window.localStorage.setItem(STORAGE_KEY, raw);
    listeners.forEach((l) => l());
  } catch {
    // Ignore quota or storage restriction errors
  }
}

function subscribe(callback: () => void) {
  listeners.push(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners = listeners.filter((l) => l !== callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function getServerSnapshot(): WebsiteAccountState {
  return DEFAULT_STATE;
}

interface UnlockContextValue {
  account: WebsiteAccountState;
  hasTier: (requiredTier: UnlockTier) => boolean;
  unlockTier: (tier: UnlockTier, profilePatch?: Partial<WebsiteAccountState>) => void;
  saveView: (view: { title: string; filtersLabel: string; href: string }) => void;
  removeView: (id: string) => void;
  logout: () => void;
}

const UnlockContext = createContext<UnlockContextValue>({
  account: DEFAULT_STATE,
  hasTier: () => false,
  unlockTier: () => {},
  saveView: () => {},
  removeView: () => {},
  logout: () => {},
});

export function UnlockProvider({ children }: { children: React.ReactNode }) {
  const account = useSyncExternalStore(subscribe, readStateFromStorage, getServerSnapshot);

  const hasTier = useCallback(
    (requiredTier: UnlockTier) => TIER_RANK[account.tier] >= TIER_RANK[requiredTier],
    [account.tier]
  );

  const unlockTier = useCallback(
    (tier: UnlockTier, profilePatch?: Partial<WebsiteAccountState>) => {
      const current = readStateFromStorage();
      const highestTier = TIER_RANK[tier] > TIER_RANK[current.tier] ? tier : current.tier;
      writeStateToStorage({
        ...current,
        ...profilePatch,
        tier: highestTier,
      });
    },
    []
  );

  const saveView = useCallback((view: { title: string; filtersLabel: string; href: string }) => {
    const current = readStateFromStorage();
    const exists = current.savedViews.some((v) => v.href === view.href);
    if (exists) return;
    const now = new Date();
    const d = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
    writeStateToStorage({
      ...current,
      savedViews: [
        {
          id: `view-${now.getTime()}`,
          title: view.title,
          filtersLabel: view.filtersLabel,
          href: view.href,
          savedAt: d,
        },
        ...current.savedViews,
      ],
    });
  }, []);

  const removeView = useCallback((id: string) => {
    const current = readStateFromStorage();
    writeStateToStorage({
      ...current,
      savedViews: current.savedViews.filter((v) => v.id !== id),
    });
  }, []);

  const logout = useCallback(() => {
    writeStateToStorage({ ...DEFAULT_STATE, tier: "none" });
  }, []);

  return (
    <UnlockContext.Provider value={{ account, hasTier, unlockTier, saveView, removeView, logout }}>
      {children}
    </UnlockContext.Provider>
  );
}

export function useUnlock() {
  return useContext(UnlockContext);
}
