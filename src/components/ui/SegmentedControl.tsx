"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

export interface SegmentedControlProps<T extends string = string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: "sm" | "md";
  ariaLabel: string;
  className?: string;
}

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  size = "md",
  ariaLabel,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex rounded-full bg-[var(--surface-subtle)] p-0.5 ring-1 ring-[var(--border)] ring-inset",
        className
      )}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)]",
              size === "sm"
                ? "min-h-[32px] px-3 text-[13px]"
                : "min-h-[38px] min-w-[44px] px-4 text-sm",
              selected
                ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm ring-1 ring-[var(--border-strong)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            )}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className="aw-num text-xs opacity-75">{opt.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
