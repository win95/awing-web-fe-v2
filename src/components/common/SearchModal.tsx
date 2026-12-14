"use client";

import React, { useState, useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import type { Locale, Market } from "@/lib/i18n/config";

export interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  locale: Locale;
  market: Market;
}

/**
 * Search modal shell for Header layout.
 */
export function SearchModal({ isOpen, onClose, locale }: SearchModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const isVi = locale === "vi";

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-20 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? "Tìm kiếm" : "Search"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[640px] overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-5 w-5 text-[var(--ink-muted)]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isVi ? "Tìm kiếm..." : "Search..."}
            className="w-full bg-transparent text-base text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={isVi ? "Đóng" : "Close"}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="p-6 text-center text-sm text-[var(--ink-muted)]">
          {query ? query : isVi ? "Nhập từ khóa để tìm kiếm" : "Type to search"}
        </div>
      </div>
    </div>
  );
}
