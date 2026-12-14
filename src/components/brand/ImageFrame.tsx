import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export interface ImageFrameProps {
  src?: string | null;
  alt: string;
  ratio?: "hero" | "landscape" | "square" | "portrait" | "story";
  treatment?: "none" | "duotone" | "scrim" | "red-tint";
  focal?: string;
  placeholder?: string;
  caption?: string;
  credit?: string;
  aiGenerated?: boolean;
  aiLabel?: string;
  className?: string;
  children?: React.ReactNode;
}

const RATIO_CLASS: Record<NonNullable<ImageFrameProps["ratio"]>, string> = {
  hero: "aspect-video",
  landscape: "aspect-[3/2]",
  square: "aspect-square",
  portrait: "aspect-[4/5]",
  story: "aspect-[9/16]",
};

/**
 * Responsive photography frame with AWING crop ratios, gradient scrims, duotone/tint treatments,
 * photo credit, and optional AI disclosure badge.
 */
export function ImageFrame({
  src,
  alt,
  ratio = "landscape",
  treatment = "none",
  focal,
  placeholder,
  caption,
  credit,
  aiGenerated = false,
  aiLabel = "Ảnh minh hoạ tạo bởi AI",
  className,
  children,
}: ImageFrameProps) {
  const hasOverlay = Boolean(children);

  return (
    <figure className={cn("m-0 flex flex-col gap-2", className)}>
      <div
        className={cn(
          "relative isolate w-full overflow-hidden rounded-[var(--radius-md)] bg-[var(--image-placeholder)]",
          RATIO_CLASS[ratio],
          treatment === "duotone" && "aw-img--duotone",
          hasOverlay && "text-white"
        )}
      >
        {src ? (
          <Image
            src={src}
            alt={alt}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 60vw, 760px"
            style={focal ? { objectPosition: focal } : undefined}
            className="object-cover"
          />
        ) : (
          <div
            role="img"
            aria-label={alt || placeholder || "Image placeholder"}
            className="flex h-full w-full items-center justify-center bg-gradient-to-b from-white to-[#e3e5ea] p-4 text-center text-sm font-medium text-[var(--ink-muted)]"
          >
            {placeholder || alt}
          </div>
        )}

        {treatment === "duotone" && (
          <div aria-hidden="true" className="absolute inset-0 bg-[#891e16] mix-blend-screen" />
        )}

        {treatment === "red-tint" && (
          <div aria-hidden="true" className="absolute inset-0 bg-[rgba(137,30,22,0.78)]" />
        )}

        {(treatment === "scrim" || (hasOverlay && treatment === "none")) && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
          />
        )}

        {hasOverlay && (
          <div
            className={cn(
              "relative z-10 flex h-full w-full flex-col justify-end p-6 text-white",
              treatment !== "red-tint" && "justify-end"
            )}
          >
            {children}
          </div>
        )}

        {aiGenerated && (
          <span className="absolute top-2.5 right-2.5 z-20 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] font-semibold text-white">
            {aiLabel}
          </span>
        )}
      </div>

      {(caption || credit) && (
        <figcaption className="text-[13px] leading-[18px] text-[var(--ink-muted)]">
          {caption}
          {caption && credit ? " · " : null}
          {credit && <span className="whitespace-nowrap">Ảnh: {credit}</span>}
        </figcaption>
      )}
    </figure>
  );
}
