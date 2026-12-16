import React from "react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";

// Sub-navigation shared by Overview and Explorer (Figma: red underline on active tab).
export function NetworkSubNav({
  locale,
  active,
  overviewLabel,
  explorerLabel,
}: {
  locale: string;
  active: "overview" | "explorer";
  overviewLabel: string;
  explorerLabel: string;
}) {
  const tab = (isActive: boolean) =>
    cn(
      "inline-flex h-12 items-center border-b-2 px-1 text-[15px] font-bold whitespace-nowrap no-underline",
      isActive
        ? "border-[var(--accent)] text-[var(--ink)]"
        : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
    );
  return (
    <nav aria-label="Network" className="border-b border-[var(--border)] bg-[var(--surface)]">
      <div className="aw-container flex gap-6 overflow-x-auto">
        <Link href={`/${locale}/network`} className={tab(active === "overview")}>
          {overviewLabel}
        </Link>
        <Link href={`/${locale}/network/explorer`} className={tab(active === "explorer")}>
          {explorerLabel}
        </Link>
      </div>
    </nav>
  );
}

// Pill tab: 44px, selected = ink background with surface text (theme tokens).
export function PillLink({
  href,
  active,
  children,
  className,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex h-11 shrink-0 items-center justify-center rounded-full border px-5 text-sm font-bold whitespace-nowrap no-underline transition-colors",
        active
          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--surface)]"
          : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)]",
        className
      )}
    >
      {children}
    </Link>
  );
}

export function EmptySection({ title, description }: { title: string; description: string }) {
  return <EmptyState title={title} description={description} className="py-8" />;
}

// Horizontal reach bar used in ranking tables.
export function ReachBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.max(1.5, (value / max) * 100) : 0;
  return (
    <span
      aria-hidden="true"
      className="block h-2 w-full min-w-16 overflow-hidden rounded-full bg-[var(--surface-subtle)]"
    >
      <span className="block h-full rounded-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
    </span>
  );
}

export function Panel({
  children,
  className,
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div
      id={id}
      className={cn(
        "rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 md:p-6",
        className
      )}
    >
      {children}
    </div>
  );
}
