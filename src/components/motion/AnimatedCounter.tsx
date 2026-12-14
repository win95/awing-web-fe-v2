"use client";

import React, { useEffect, useState, useRef } from "react";
import { formatNumber } from "@/lib/i18n/formatters";
import { useReducedMotion } from "@/lib/useReducedMotion";

export interface AnimatedCounterProps {
  targetValue: number;
  durationMs?: number;
  decimals?: number;
}

export function AnimatedCounter({
  targetValue,
  durationMs = 1200,
  decimals = 0,
}: AnimatedCounterProps) {
  const prefersReducedMotion = useReducedMotion();
  const [currentValue, setCurrentValue] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasStarted) {
          setHasStarted(true);
        }
      },
      { threshold: 0.1 }
    );

    const el = containerRef.current;
    if (el) observer.observe(el);

    return () => {
      if (el) observer.unobserve(el);
    };
  }, [hasStarted, prefersReducedMotion]);

  useEffect(() => {
    if (!hasStarted || prefersReducedMotion) return;

    let startTimestamp: number | null = null;
    let animationFrameId: number;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / durationMs, 1);

      // Ease-out cubic curve: 1 - Math.pow(1 - progress, 3)
      const easeOutProgress = 1 - Math.pow(1 - progress, 3);
      const nextVal = easeOutProgress * targetValue;

      setCurrentValue(nextVal);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      } else {
        setCurrentValue(targetValue);
      }
    };

    animationFrameId = requestAnimationFrame(step);

    return () => cancelAnimationFrame(animationFrameId);
  }, [hasStarted, targetValue, durationMs, prefersReducedMotion]);

  if (prefersReducedMotion) {
    return <span className="tabular-nums">{formatNumber(targetValue)}</span>;
  }

  return (
    <span ref={containerRef} className="tabular-nums">
      {formatNumber(Number(currentValue.toFixed(decimals)))}
    </span>
  );
}
