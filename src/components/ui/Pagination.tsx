"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  pageLabel?: string;
  prevLabel?: string;
  nextLabel?: string;
  className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  pageLabel = "Trang",
  prevLabel = "Trước",
  nextLabel = "Sau",
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const renderPageNumbers = () => {
    const pages: (number | string)[] = [];
    const delta = 1;

    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= currentPage - delta && i <= currentPage + delta)) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== "...") {
        pages.push("...");
      }
    }

    return pages;
  };

  return (
    <nav
      className={cn("flex items-center justify-between gap-2 sm:justify-center", className)}
      aria-label="Pagination"
    >
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-full px-3 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-45"
        aria-label={prevLabel}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">{prevLabel}</span>
      </button>

      {/* Compact indicator on narrow screens */}
      <span className="aw-num px-3 text-sm font-semibold text-[var(--ink)] sm:hidden">
        {pageLabel} {currentPage} / {totalPages}
      </span>

      {/* Desktop numbered pills */}
      <ul className="m-0 hidden list-none gap-1 p-0 sm:flex">
        {renderPageNumbers().map((page, index) => {
          if (page === "...") {
            return (
              <li key={`ellipsis-${index}`}>
                <span className="inline-flex h-11 min-w-[32px] items-center justify-center text-sm text-[var(--ink-muted)]">
                  …
                </span>
              </li>
            );
          }

          const isCurrent = page === currentPage;
          return (
            <li key={page}>
              <button
                type="button"
                onClick={() => onPageChange(page as number)}
                className={cn(
                  "aw-num inline-flex h-11 min-w-[44px] items-center justify-center rounded-full px-2 text-sm font-semibold transition-colors",
                  isCurrent
                    ? "bg-[var(--ink)] text-[var(--surface)]"
                    : "text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                )}
                aria-current={isCurrent ? "page" : undefined}
              >
                {page}
              </button>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-full px-3 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-45"
        aria-label={nextLabel}
      >
        <span className="hidden sm:inline">{nextLabel}</span>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
