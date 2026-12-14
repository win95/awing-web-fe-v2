import React from "react";
import { cn } from "@/lib/utils";

export interface LogoTileProps extends React.HTMLAttributes<HTMLDivElement> {
  name: string;
  href?: string;
  children: React.ReactNode;
}

/**
 * Partner/client logo tile aligned with Figma Layout/Logo tile (200x120, radius 12px).
 */
export function LogoTile({ name, href, children, className, ...props }: LogoTileProps) {
  const baseClass = cn(
    "flex min-h-[120px] items-center justify-center rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-6 py-4 transition-colors duration-150",
    "hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
    className
  );

  if (href) {
    return (
      <a href={href} aria-label={name} className={baseClass}>
        {children}
      </a>
    );
  }

  return (
    <div aria-label={name} className={baseClass} {...props}>
      {children}
    </div>
  );
}
