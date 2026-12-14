import React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  homeHref?: string;
  className?: string;
  showHomeIcon?: boolean;
}

/**
 * AWING DS 1.3 Breadcrumb:
 * - Full trail on >=600px (sm)
 * - Compact single "‹ Parent" back link on narrow mobile screens (<600px)
 */
export function Breadcrumb({
  items,
  homeHref = "/",
  className,
  showHomeIcon = true,
}: BreadcrumbProps) {
  const parentItem =
    items.length >= 2
      ? items[items.length - 2]
      : showHomeIcon
        ? { label: "Home", href: homeHref }
        : null;

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn("flex items-center text-sm font-medium text-[var(--ink-muted)]", className)}
    >
      {/* Mobile compact back link (<640px) */}
      {parentItem?.href && (
        <Link
          href={parentItem.href}
          className="inline-flex min-h-[44px] items-center gap-1 font-bold text-[var(--ink)] no-underline sm:hidden"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="line-clamp-1">{parentItem.label}</span>
        </Link>
      )}

      {/* Desktop/Tablet full trail */}
      <ol className="hidden flex-wrap items-center gap-1 sm:inline-flex">
        {showHomeIcon && (
          <li className="inline-flex items-center">
            <Link
              href={homeHref}
              className="inline-flex min-h-[32px] items-center text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] hover:underline"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Trang chủ</span>
            </Link>
          </li>
        )}

        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={`${item.label}-${index}`} className="inline-flex items-center">
              {(index > 0 || showHomeIcon) && (
                <ChevronRight
                  className="mx-1 h-4 w-4 shrink-0 text-[var(--ink-muted)] opacity-70"
                  aria-hidden="true"
                />
              )}
              {isLast || !item.href ? (
                <span
                  className="line-clamp-1 font-bold text-[var(--ink)]"
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="line-clamp-1 inline-flex min-h-[32px] items-center text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] hover:underline"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
