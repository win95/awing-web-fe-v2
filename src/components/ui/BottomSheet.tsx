"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Mobile bottom sheet aligned with Figma Layout/BottomSheet (pt-2 px-4 pb-6, gap-4).
 */
export function BottomSheet({ open, onClose, title, children, className }: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--overlay-backdrop)]"
      role="dialog"
      aria-modal="true"
      aria-label={title || "Bottom sheet"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "flex max-h-[85vh] w-full max-w-[599px] flex-col gap-4 rounded-t-[16px] bg-[var(--surface)] px-4 pt-2 pb-6 shadow-2xl",
          className
        )}
      >
        <div
          className="mx-auto h-1 w-10 rounded-full bg-[var(--border-strong)]"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between gap-2">
          {title ? <h3 className="aw-h4 m-0">{title}</h3> : <span />}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
