"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/useReducedMotion";

export interface LogoAFoldEffectProps {
  className?: string;
  size?: number;
}

/**
 * Hiệu ứng Logo chữ A tạo hình dải ruộng bậc thang - băng gấp origami
 * Với hiệu ứng gấp dải ruộng-băng (terraced ribbon fold animation) khi tải trang
 * Tự động tuân thủ prefers-reduced-motion
 */
export function LogoAFoldEffect({ className, size = 64 }: LogoAFoldEffectProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;

    const timer = setTimeout(() => {
      setIsLoaded(true);
    }, 100);

    return () => clearTimeout(timer);
  }, [reducedMotion]);

  return (
    <div
      className={cn("inline-flex items-center justify-center select-none", className)}
      style={{ width: size, height: size }}
      aria-label="AW Logo A Fold"
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient id="fold-grad-1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
          <linearGradient id="fold-grad-2" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="100%" stopColor="#DC2626" />
          </linearGradient>
          <linearGradient id="fold-grad-3" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F87171" />
            <stop offset="100%" stopColor="#B91C1C" />
          </linearGradient>
          <linearGradient id="fold-grad-4" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FECACA" />
            <stop offset="100%" stopColor="#DC2626" />
          </linearGradient>
        </defs>

        {/* 
          Stylized Geometric "A" with folded terraced ribbons
          Segment 1: Left Pillar Ribbon (Ruộng dải dưới trái)
        */}
        <polygon
          points="20,86 42,42 50,56 32,92"
          fill="url(#fold-grad-1)"
          style={{
            opacity: isLoaded || reducedMotion ? 1 : 0,
            transform: isLoaded || reducedMotion ? "scale(1)" : "scale(0.85) translateY(10px)",
            transformOrigin: "bottom left",
            transition: reducedMotion ? "none" : "all 600ms cubic-bezier(0.16, 1, 0.3, 1)",
            transitionDelay: "100ms",
          }}
        />

        {/* Segment 2: Apex Ribbon (Gấp nếp đỉnh chóp chữ A) */}
        <polygon
          points="50,12 36,40 54,40 64,20"
          fill="url(#fold-grad-3)"
          style={{
            opacity: isLoaded || reducedMotion ? 1 : 0,
            transform:
              isLoaded || reducedMotion ? "scale(1) rotate(0deg)" : "scale(0.8) rotate(-10deg)",
            transformOrigin: "top center",
            transition: reducedMotion ? "none" : "all 600ms cubic-bezier(0.16, 1, 0.3, 1)",
            transitionDelay: "250ms",
          }}
        />

        {/* Segment 3: Right Pillar Terraced Ribbon (Ruộng dải nấc phải) */}
        <polygon
          points="64,20 50,56 68,92 82,86"
          fill="url(#fold-grad-2)"
          style={{
            opacity: isLoaded || reducedMotion ? 1 : 0,
            transform: isLoaded || reducedMotion ? "scale(1)" : "scale(0.85) translateY(10px)",
            transformOrigin: "bottom right",
            transition: reducedMotion ? "none" : "all 600ms cubic-bezier(0.16, 1, 0.3, 1)",
            transitionDelay: "400ms",
          }}
        />

        {/* Segment 4: Crossbar Terrace Fold (Thanh ngang dải bậc thang uốn gấp) */}
        <polygon
          points="32,60 68,60 62,70 38,70"
          fill="url(#fold-grad-4)"
          style={{
            opacity: isLoaded || reducedMotion ? 1 : 0,
            transform: isLoaded || reducedMotion ? "scaleX(1)" : "scaleX(0)",
            transformOrigin: "center",
            transition: reducedMotion ? "none" : "all 500ms cubic-bezier(0.16, 1, 0.3, 1)",
            transitionDelay: "550ms",
          }}
        />
      </svg>
    </div>
  );
}
