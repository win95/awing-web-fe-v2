"use client";

import React, { useState } from "react";
import { Calendar, Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DatePreset {
  id: string;
  label: string;
}

export interface DateRangePickerProps {
  presets?: DatePreset[];
  value: string;
  onChange: (presetId: string) => void;
  label?: string;
  className?: string;
}

const DEFAULT_PRESETS: DatePreset[] = [
  { id: "7d", label: "7 ngày qua" },
  { id: "30d", label: "30 ngày qua" },
  { id: "90d", label: "90 ngày qua" },
  { id: "12m", label: "12 tháng qua" },
];

export function DateRangePicker({
  presets = DEFAULT_PRESETS,
  value,
  onChange,
  label,
  className,
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const current = presets.find((p) => p.id === value) ?? presets[0];

  return (
    <div className={cn("relative inline-flex flex-col gap-1.5", className)}>
      {label && (
        <span className="text-xs font-bold tracking-wider text-[var(--ink-muted)] uppercase">
          {label}
        </span>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--input-bg)] px-3.5 text-sm font-semibold text-[var(--ink)] hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)]"
      >
        <span className="inline-flex items-center gap-2">
          <Calendar className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
          <span>{current.label}</span>
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-[var(--ink-muted)] transition-transform duration-150",
            open && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute top-[calc(100%+4px)] left-0 z-30 flex min-w-[210px] flex-col rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] p-1.5 shadow-lg"
        >
          {presets.map((preset) => {
            const selected = preset.id === value;
            return (
              <button
                key={preset.id}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(preset.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex items-center gap-2 rounded px-2.5 py-2 text-left text-sm transition-colors hover:bg-[var(--surface-subtle)]",
                  selected ? "font-bold text-[var(--ink)]" : "font-normal text-[var(--ink)]"
                )}
              >
                <span className="inline-flex w-4 justify-center text-[var(--accent)]">
                  {selected && <Check className="h-4 w-4" aria-hidden="true" />}
                </span>
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
