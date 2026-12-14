"use client";

import React, { forwardRef, useId } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  description?: string;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, description, error, className, id, checked, ...props }, ref) => {
    const generatedId = useId();
    const checkId = id || props.name || generatedId;

    return (
      <div className={cn("flex flex-col gap-1", className)}>
        <label
          htmlFor={checkId}
          className="flex cursor-pointer items-start gap-3 text-left select-none"
        >
          <span className="relative flex items-center pt-0.5">
            <input
              type="checkbox"
              id={checkId}
              ref={ref}
              checked={checked}
              className="peer sr-only"
              {...props}
            />
            <span
              aria-hidden="true"
              className={cn(
                "flex h-5 w-5 items-center justify-center rounded border bg-[var(--surface)] transition-colors peer-checked:border-[var(--accent)] peer-checked:bg-[var(--accent)] peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--focus-ring)]",
                error ? "border-2 border-[var(--status-error)]" : "border-[var(--border-strong)]"
              )}
            >
              {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
            </span>
          </span>
          {(label || description) && (
            <span className="flex flex-col">
              {label && (
                <span className="block text-sm font-medium text-[var(--ink)]">{label}</span>
              )}
              {description && (
                <span className="block text-xs text-[var(--ink-muted)]">{description}</span>
              )}
            </span>
          )}
        </label>
        {error && (
          <p className="m-0 ml-8 text-xs font-semibold text-[var(--status-error)]">{error}</p>
        )}
      </div>
    );
  }
);

Checkbox.displayName = "Checkbox";
