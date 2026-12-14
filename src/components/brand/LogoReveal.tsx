"use client";

import React from "react";
import Image from "next/image";
import { BRAND_ASSETS } from "@/lib/brand-assets";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { cn } from "@/lib/utils";

export interface LogoRevealProps {
  tone?: "color" | "white";
  width?: number;
  delayMs?: number;
  alt?: string;
  className?: string;
}

/**
 * Animated AWING Wordmark ribbon reveal.
 * Renders final frame statically when prefers-reduced-motion: reduce is active.
 */
export function LogoReveal({
  tone = "color",
  width = 240,
  delayMs = 0,
  alt = "AWING",
  className,
}: LogoRevealProps) {
  const reducedMotion = useReducedMotion();
  const targetW = Math.max(70, width);
  const asset = BRAND_ASSETS.wordmark;
  const useFlat = targetW < asset.flatBelow;
  const src = useFlat ? asset.flat[tone] : tone === "white" ? asset.white : asset.color;
  const targetH = Math.round(targetW / asset.ratio);

  return (
    <div
      className={cn("inline-block leading-none", className)}
      style={{ width: targetW }}
      role="img"
      aria-label={alt}
    >
      <Image
        src={src}
        alt=""
        width={targetW}
        height={targetH}
        unoptimized={useFlat}
        style={
          !reducedMotion && delayMs
            ? { animationDelay: `${delayMs}ms, calc(${delayMs}ms + var(--duration-slow))` }
            : undefined
        }
        className={cn("block h-auto", !reducedMotion && "aw-reveal-anim")}
      />
    </div>
  );
}
