"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useUnlock } from "@/lib/unlock/UnlockContext";
import { useLeadDialog } from "./LeadDialog";

// Lock overlay for gated data; renders children plain once unlocked.
export function LockedState({
  title,
  description,
  source = "network",
  children,
}: {
  title?: string;
  description?: string;
  source?: string;
  children?: React.ReactNode;
}) {
  const t = useTranslations("lead");
  const { hasTier } = useUnlock();
  const { openLeadForm } = useLeadDialog();

  if (hasTier("lead")) return <>{children}</>;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--border)]">
      {children && (
        <div aria-hidden="true" className="pointer-events-none blur-sm select-none">
          {children}
        </div>
      )}
      <div
        className={
          children
            ? "absolute inset-0 flex flex-col items-center justify-center bg-white/60 p-6 text-center"
            : "flex min-h-[270px] flex-col items-center justify-center p-6 text-center"
        }
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface-subtle)]">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="aw-h4 mt-3 mb-0">{title ?? t("lockedTitle")}</p>
        <p className="mt-1 mb-0 max-w-sm text-sm text-[var(--ink-muted)]">
          {description ?? t("lockedDescription")}
        </p>
        <Button type="button" className="mt-4" onClick={() => openLeadForm(source)}>
          {t("lockedCta")}
        </Button>
      </div>
    </div>
  );
}
