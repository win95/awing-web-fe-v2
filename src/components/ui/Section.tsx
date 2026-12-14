import React from "react";
import { cn } from "@/lib/utils";

export type SectionBackground = "default" | "subtle" | "inverse";

export interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  background?: SectionBackground;
  container?: boolean;
}

const sectionBgStyles: Record<SectionBackground, string> = {
  default: "bg-[var(--surface)] text-[var(--ink)]",
  subtle: "bg-[var(--surface-subtle)] text-[var(--ink)]",
  inverse: "bg-[#111318] text-white",
};

/**
 * Page section wrapper aligned with Figma Layout/Section (Default, Subtle, Inverse).
 */
export function Section({
  background = "default",
  container = true,
  className,
  children,
  ...props
}: SectionProps) {
  return (
    <section
      data-theme={background === "inverse" ? "dark" : undefined}
      className={cn("py-12 md:py-16 lg:py-24", sectionBgStyles[background], className)}
      {...props}
    >
      {container ? <div className="aw-container">{children}</div> : children}
    </section>
  );
}

export type SectionHeadingAlign = "left" | "center" | "split";

export interface SectionHeadingProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  align?: SectionHeadingAlign;
  as?: "h1" | "h2" | "h3";
  className?: string;
}

/**
 * Section header primitive aligned with Figma Layout/SectionHeading (Left, Center, Split).
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "left",
  as: Heading = "h2",
  className,
}: SectionHeadingProps) {
  if (align === "split") {
    return (
      <div
        className={cn("flex flex-col gap-6 md:flex-row md:items-end md:justify-between", className)}
      >
        <div className="flex max-w-[720px] flex-col gap-3">
          {eyebrow && <div className="aw-eyebrow m-0">{eyebrow}</div>}
          <Heading className="aw-h2 m-0">{title}</Heading>
          {description && <p className="aw-lead m-0">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex max-w-[720px] flex-col gap-3",
        align === "center" && "mx-auto items-center text-center",
        className
      )}
    >
      {eyebrow && <div className="aw-eyebrow m-0">{eyebrow}</div>}
      <Heading className="aw-h2 m-0">{title}</Heading>
      {description && <p className="aw-lead m-0">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export type CtaBandLayout = "row" | "stack" | "contained";

export interface CtaBandProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions: React.ReactNode;
  layout?: CtaBandLayout;
  inverse?: boolean;
  className?: string;
}

/**
 * CTA band aligned with Figma Layout/CTA band (Row, Stack, Contained).
 */
export function CtaBand({
  eyebrow,
  title,
  description,
  actions,
  layout = "row",
  inverse = true,
  className,
}: CtaBandProps) {
  const surface = inverse
    ? "bg-[#111318] text-white"
    : "bg-[var(--surface-subtle)] text-[var(--ink)] border border-[var(--border)]";

  if (layout === "contained") {
    return (
      <div
        data-theme={inverse ? "dark" : undefined}
        className={cn(
          "flex flex-col gap-6 rounded-[12px] px-8 py-7 lg:flex-row lg:items-center lg:justify-between lg:gap-12",
          surface,
          className
        )}
      >
        <div className="flex max-w-[680px] flex-col gap-2">
          {eyebrow && <div className="aw-eyebrow m-0">{eyebrow}</div>}
          <h3 className="aw-h3 m-0">{title}</h3>
          {description && (
            <p
              className={cn(
                "m-0 text-base leading-6",
                inverse ? "text-white/80" : "text-[var(--ink-muted)]"
              )}
            >
              {description}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>
      </div>
    );
  }

  return (
    <div
      data-theme={inverse ? "dark" : undefined}
      className={cn("w-full px-4 py-12 md:px-8", surface, className)}
    >
      <div
        className={cn(
          "aw-container flex",
          layout === "stack"
            ? "flex-col items-start gap-6"
            : "flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-12"
        )}
      >
        <div className="flex max-w-[680px] flex-col gap-2">
          {eyebrow && <div className="aw-eyebrow m-0">{eyebrow}</div>}
          <h2 className="aw-h2 m-0">{title}</h2>
          {description && (
            <p
              className={cn(
                "m-0 text-base leading-6",
                inverse ? "text-white/80" : "text-[var(--ink-muted)]"
              )}
            >
              {description}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>
      </div>
    </div>
  );
}
