"use client";

import React from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { cn } from "@/lib/utils";

// Decorative looping background. With prefers-reduced-motion the video is not
// rendered at all (no download, no motion) and only the poster shows.
export function BackgroundVideo({
  src,
  poster,
  className,
}: {
  src: string;
  poster: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative poster / reduced-motion fallback */}
      <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
      {!reduced && (
        <video
          className="absolute inset-0 h-full w-full object-cover"
          src={src}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          tabIndex={-1}
          disablePictureInPicture
          disableRemotePlayback
        />
      )}
    </div>
  );
}
