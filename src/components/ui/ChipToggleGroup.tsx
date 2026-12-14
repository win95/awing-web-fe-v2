"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface ChipOption<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

export interface ChipToggleGroupProps<T extends string = string> {
  options: ChipOption<T>[];
  selected: T[];
  onChange: (next: T[]) => void;
  multiple?: boolean;
  ariaLabel: string;
  className?: string;
}

export function ChipToggleGroup<T extends string = string>({
  options,
  selected,
  onChange,
  multiple = false,
  ariaLabel,
  className,
}: ChipToggleGroupProps<T>) {
  const handleToggle = (val: T) => {
    if (multiple) {
      const exists = selected.includes(val);
      onChange(exists ? selected.filter((item) => item !== val) : [...selected, val]);
    } else {
      onChange([val]);
    }
  };

  return (
    <div role="group" aria-label={ariaLabel} className={cn("flex flex-wrap gap-2", className)}>
      {options.map((opt) => {
        const isActive = selected.includes(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => handleToggle(opt.value)}
            className={cn(
              "inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
              isActive
                ? "border-[var(--ink)] bg-[var(--ink)] font-bold text-[var(--surface)]"
                : "border-[var(--border-strong)] bg-[var(--surface)] font-medium text-[var(--ink)] hover:border-[var(--ink)]"
            )}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className="aw-num text-xs opacity-75">({opt.count})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
