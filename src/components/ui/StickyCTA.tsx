"use client";

import React from "react";
import Link from "next/link";
import { buttonVariants } from "./Button";
import { cn } from "@/lib/utils";

export interface StickyCTAProps {
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  productScoped?: boolean;
  className?: string;
}

/**
 * Mobile-only sticky bottom CTA bar per AWING DS 1.3 (hidden on >=1024px)
 */
export function StickyCTA({
  primaryLabel,
  primaryHref,
  secondaryLabel,
  secondaryHref,
  productScoped = false,
  className,
}: StickyCTAProps) {
  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-[var(--border)] bg-[var(--sticky-cta-bg)] px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.06)] lg:hidden",
        className
      )}
    >
      {secondaryLabel && secondaryHref && (
        <Link
          href={secondaryHref}
          className={buttonVariants({ variant: "secondary", className: "min-h-[48px] flex-1" })}
        >
          {secondaryLabel}
        </Link>
      )}
      <Link
        href={primaryHref}
        className={buttonVariants({
          variant: productScoped ? "product" : "primary",
          className: "min-h-[48px] flex-1",
        })}
      >
        {primaryLabel}
      </Link>
    </div>
  );
}
