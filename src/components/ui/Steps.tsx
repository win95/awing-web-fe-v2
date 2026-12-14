import React from "react";
import { cn } from "@/lib/utils";

export interface StepItem {
  number?: string | number;
  title: string;
  description?: string;
}

export interface StepsProps {
  items: StepItem[];
  layout?: "horizontal" | "vertical";
  className?: string;
}

/**
 * Step sequence aligned with Figma Layout/Steps (Horizontal, Vertical).
 */
export function Steps({ items, layout = "horizontal", className }: StepsProps) {
  return (
    <ol
      className={cn(
        "m-0 list-none p-0",
        layout === "horizontal"
          ? "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4"
          : "flex flex-col gap-6",
        className
      )}
    >
      {items.map((item, idx) => (
        <li key={item.title + idx} className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-subtle)] text-xs font-extrabold text-[var(--accent)] tabular-nums"
          >
            {item.number ?? String(idx + 1).padStart(2, "0")}
          </span>
          <div className="flex flex-col gap-1">
            <h3 className="m-0 text-base leading-6 font-bold text-[var(--ink)]">{item.title}</h3>
            {item.description && (
              <p className="m-0 text-sm leading-5 text-[var(--ink-muted)]">{item.description}</p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
