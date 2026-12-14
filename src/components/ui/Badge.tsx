import React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps {
  tone?: "neutral" | "accent" | "success" | "warning" | "error" | "info" | "product";
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Badge({ tone = "neutral", dot = false, children, className }: BadgeProps) {
  const toneClasses: Record<NonNullable<BadgeProps["tone"]>, string> = {
    neutral: "bg-[var(--surface-subtle)] text-[var(--ink)]",
    accent: "bg-[var(--accent-subtle)] text-[#891e16]",
    success: "bg-[var(--status-success-bg)] text-[var(--status-success)]",
    warning: "bg-[var(--status-warning-bg)] text-[var(--status-warning)]",
    error: "bg-[var(--status-error-bg)] text-[var(--status-error)]",
    info: "bg-[var(--status-info-bg)] text-[var(--status-info)]",
    product: "bg-[var(--product-subtle)] text-[var(--product-text)]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs leading-[18px] font-bold whitespace-nowrap",
        toneClasses[tone],
        className
      )}
    >
      {dot && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
