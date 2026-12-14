"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CarouselControlsProps {
  onPrev: () => void;
  onNext: () => void;
  canPrev?: boolean;
  canNext?: boolean;
  currentIndex?: number;
  total?: number;
  prevLabel?: string;
  nextLabel?: string;
  className?: string;
}

/**
 * Carousel prev/next + indicator controls aligned with Figma Layout/Carousel controls (44px tap targets).
 */
export function CarouselControls({
  onPrev,
  onNext,
  canPrev = true,
  canNext = true,
  currentIndex,
  total,
  prevLabel = "Previous",
  nextLabel = "Next",
  className,
}: CarouselControlsProps) {
  const btnClass =
    "inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface-subtle)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]";

  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <button
        type="button"
        onClick={onPrev}
        disabled={!canPrev}
        aria-label={prevLabel}
        className={btnClass}
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      {typeof currentIndex === "number" && typeof total === "number" && total > 0 && (
        <span className="px-2 text-sm font-semibold text-[var(--ink-muted)] tabular-nums">
          {currentIndex + 1} / {total}
        </span>
      )}
      <button
        type="button"
        onClick={onNext}
        disabled={!canNext}
        aria-label={nextLabel}
        className={btnClass}
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}
