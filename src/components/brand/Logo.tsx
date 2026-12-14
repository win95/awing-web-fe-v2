"use client";

import React from "react";
import Image from "next/image";
import { BRAND_ASSETS } from "@/lib/brand-assets";
import { cn } from "@/lib/utils";

export interface LogoProps {
  variant?: "wordmark" | "symbol";
  tone?: "color" | "white" | "black";
  width?: number;
  flat?: boolean;
  alt?: string;
  className?: string;
  priority?: boolean;
}

/**
 * AWING Logo (Wordmark & Symbol).
 * Automatically switches from gradient PNG ribbons to flat SVG below 120px (wordmark) / 32px (symbol),
 * or whenever tone="black" is selected.
 */
export function Logo({
  variant = "wordmark",
  tone = "color",
  width,
  flat,
  alt = "AWING",
  className,
  priority = false,
}: LogoProps) {
  const minW = variant === "symbol" ? 13 : 70;
  const targetW = Math.max(minW, width ?? (variant === "symbol" ? 32 : 140));
  const asset = BRAND_ASSETS[variant];
  const useFlat =
    flat === true || tone === "black" || (flat !== false && targetW < asset.flatBelow);

  const src = useFlat ? asset.flat[tone] : tone === "white" ? asset.white : asset.color;

  const targetH = Math.round(targetW / asset.ratio);

  return (
    <Image
      src={src}
      alt={alt}
      width={targetW}
      height={targetH}
      priority={priority}
      unoptimized={useFlat}
      data-flat={useFlat ? "" : undefined}
      className={cn("aw-logo block h-auto select-none", className)}
    />
  );
}
