import React from "react";
import Image from "next/image";
import { BRAND_ASSETS, type PlatformIconKey } from "@/lib/brand-assets";
import { cn } from "@/lib/utils";

export interface PlatformIconProps {
  platform: PlatformIconKey;
  size?: number;
  showCaption?: boolean;
  className?: string;
}

/**
 * AWING Platform Product Icon with optional title & subtitle caption.
 */
export function PlatformIcon({
  platform,
  size = 56,
  showCaption = true,
  className,
}: PlatformIconProps) {
  const item = BRAND_ASSETS.platform[platform];

  if (!showCaption) {
    return (
      <Image
        src={item.src}
        alt={item.title}
        width={size}
        height={size}
        className={cn("block shrink-0 rounded-xl object-contain", className)}
      />
    );
  }

  return (
    <figure className={cn("m-0 flex items-center gap-4", className)}>
      <Image
        src={item.src}
        alt={item.title}
        width={size}
        height={size}
        className="block shrink-0 rounded-xl object-contain"
      />
      <figcaption className="flex flex-col text-sm leading-5">
        <strong className="font-extrabold text-[var(--ink)]">{item.title}</strong>
        <span className="text-[var(--ink-muted)]">{item.subtitle}</span>
      </figcaption>
    </figure>
  );
}
