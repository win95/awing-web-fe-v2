"use client";

import React, { forwardRef, useId } from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  showCount?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    { label, error, helperText, showCount, className, id, rows = 4, value, maxLength, ...props },
    ref
  ) => {
    const generatedId = useId();
    const areaId = id || props.name || generatedId;
    const currentLen = typeof value === "string" ? value.length : 0;

    return (
      <div className="w-full space-y-1.5 text-left">
        {label && (
          <label htmlFor={areaId} className="block text-sm font-semibold text-[var(--ink)]">
            {label}
            {props.required && <span className="ml-1 text-[var(--status-error)]">*</span>}
          </label>
        )}
        <textarea
          id={areaId}
          ref={ref}
          rows={rows}
          value={value}
          maxLength={maxLength}
          className={cn(
            "w-full resize-y rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--input-bg)] px-3.5 py-2.5 text-base leading-6 text-[var(--ink)] transition-colors placeholder:text-[var(--ink-muted)] focus:border-[var(--focus-ring)] focus:ring-1 focus:ring-[var(--focus-ring)] focus:outline-none disabled:cursor-not-allowed disabled:bg-[var(--surface-subtle)]",
            error &&
              "border-2 border-[var(--status-error)] focus:border-[var(--status-error)] focus:ring-[var(--status-error)]",
            className
          )}
          {...props}
        />
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {error ? (
              <p className="text-xs font-semibold text-[var(--status-error)]">{error}</p>
            ) : helperText ? (
              <p className="text-xs text-[var(--ink-muted)]">{helperText}</p>
            ) : null}
          </div>
          {showCount && maxLength && (
            <span className="aw-num shrink-0 text-xs text-[var(--ink-muted)]">
              {currentLen.toLocaleString()} / {maxLength.toLocaleString()}
            </span>
          )}
        </div>
      </div>
    );
  }
);

Textarea.displayName = "Textarea";
