import React from "react";
import { SearchX } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, icon, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-1 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--ink-muted)]">
        {icon ?? <SearchX className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h3 className="m-0 text-lg font-bold text-[var(--ink)]">{title}</h3>
      {description && (
        <p className="m-0 max-w-md text-sm leading-5 text-[var(--ink-muted)]">{description}</p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
