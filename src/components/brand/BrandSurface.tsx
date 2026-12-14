"use client";

import React from "react";
import Image from "next/image";
import { BRAND_ASSETS, type PatternShape } from "@/lib/brand-assets";
import { cn } from "@/lib/utils";

export interface BrandSurfaceProps {
  tone?: "red-gradient" | "blue-gradient" | "red" | "blue" | "dark" | "white";
  pattern?: PatternShape;
  patternOpacity?: number;
  centered?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Branded AWING surface container with optional geometric watermark pattern.
 */
export function BrandSurface({
  tone = "dark",
  pattern = "triangle",
  patternOpacity = 0.16,
  centered = false,
  className,
  children,
}: BrandSurfaceProps) {
  const toneClass: Record<NonNullable<BrandSurfaceProps["tone"]>, string> = {
    "red-gradient": "aw-surface--red-gradient aw-on-dark",
    "blue-gradient": "aw-surface--blue-gradient aw-on-dark",
    red: "aw-surface--red aw-on-dark",
    blue: "aw-surface--blue aw-on-dark",
    dark: "aw-surface--black aw-on-dark",
    white: "aw-surface--white",
  };

  return (
    <div
      data-theme={tone === "white" ? undefined : "dark"}
      className={cn("aw-surface rounded-2xl", toneClass[tone], className)}
    >
      {pattern && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -bottom-16 w-[280px] select-none sm:w-[340px]"
          style={{ opacity: patternOpacity }}
        >
          <Image
            src={BRAND_ASSETS.pattern[pattern]}
            alt=""
            width={340}
            height={340}
            className="h-auto w-full object-contain"
          />
        </div>
      )}
      <div className={cn("relative z-10 w-full", centered && "mx-auto max-w-2xl text-center")}>
        {children}
      </div>
    </div>
  );
}
