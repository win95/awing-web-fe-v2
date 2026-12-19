"use client";

import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { Locale } from "@/lib/i18n/config";
import {
  formatCompact,
  formatInt,
  formatPct,
  formatSignedPct,
} from "@/lib/network/shared";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";

// Shared data-motion layer for Network V2 (Overview + Explorer): one synced
// 400-600ms beat per filter/deep-link change, no animation library. Server
// HTML always carries the final value; client effects interpolate from the
// previous value (0 on first entry) and land exactly on the final value.
export const MOTION_MS = 560;
const EASE = "cubic-bezier(0.2, 0, 0, 1)"; // --ease-standard
const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

function easeOut(t: number): number {
  // Approximation of --ease-standard cubic-bezier(0.2, 0, 0, 1).
  return 1 - Math.pow(1 - t, 3);
}

export type NumberFormat = "compact" | "int" | "pct0" | "pct1" | "signedPct";

function formatValue(value: number, format: NumberFormat, locale: Locale): string {
  switch (format) {
    case "compact":
      return formatCompact(value, locale);
    case "pct0":
      return formatPct(value, locale, 0);
    case "pct1":
      return formatPct(value, locale, 1);
    case "signedPct":
      return formatSignedPct(value, locale);
    default:
      return formatInt(value, locale);
  }
}

/** Number that interpolates previous -> value; entry counts up from 0. */
export function AnimatedNumber({
  value,
  format = "int",
  locale,
  suffix = "",
  duration = MOTION_MS,
  delay = 0,
  className,
}: {
  value: number;
  format?: NumberFormat;
  locale: Locale;
  suffix?: string;
  duration?: number;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const prevRef = useRef<number | null>(null);
  const reduced = useReducedMotion();

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const from = prevRef.current ?? 0;
    prevRef.current = value;
    if (reduced || from === value) {
      el.textContent = formatValue(value, format, locale) + suffix;
      return;
    }
    let raf = 0;
    let start: number | null = null;
    el.textContent = formatValue(from, format, locale) + suffix;
    const tick = (now: number) => {
      if (start == null) start = now + delay;
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const current = from + (value - from) * easeOut(t);
      el.textContent =
        formatValue(t === 1 ? value : current, format, locale) + suffix;
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, format, locale, suffix, duration, delay, reduced]);

  return (
    <span ref={ref} className={className}>
      {formatValue(value, format, locale) + suffix}
    </span>
  );
}

/** Fade/slide a block in once when it first enters the viewport. */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [state, setState] = useState<"idle" | "hidden" | "shown">("idle");

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      setState("shown");
      return;
    }
    setState("hidden");
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState("shown");
          io.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  return (
    <div
      ref={ref}
      className={className}
      style={
        state === "idle" || reduced
          ? undefined
          : {
              opacity: state === "shown" ? 1 : 0,
              transform: state === "shown" ? "none" : "translateY(12px)",
              transition: `opacity 420ms ${EASE} ${delay}ms, transform 420ms ${EASE} ${delay}ms`,
            }
      }
    >
      {children}
    </div>
  );
}

/**
 * FLIP wrapper: direct children carrying data-flip-key glide from their old
 * position to the new one when order/membership changes; new children
 * fade+scale in. Entry staggers children in reading order.
 */
export function FlipList({
  children,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "ol" | "ul";
}) {
  const ref = useRef<HTMLElement | null>(null);
  const prevRef = useRef<Map<string, { x: number; y: number }> | null>(null);
  const reduced = useReducedMotion();

  useIsoLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = Array.from(
      root.querySelectorAll<HTMLElement>("[data-flip-key]")
    );
    const rootRect = root.getBoundingClientRect();
    const next = new Map<string, { x: number; y: number }>();
    for (const item of items) {
      const r = item.getBoundingClientRect();
      next.set(item.dataset.flipKey ?? "", {
        x: r.left - rootRect.left,
        y: r.top - rootRect.top,
      });
    }
    const prev = prevRef.current;
    prevRef.current = next;
    if (reduced) return;
    items.forEach((item, index) => {
      const key = item.dataset.flipKey ?? "";
      const before = prev?.get(key);
      const after = next.get(key);
      if (!after) return;
      if (prev == null) {
        item.animate(
          [
            { opacity: 0, transform: "translateY(10px)" },
            { opacity: 1, transform: "none" },
          ],
          {
            duration: 420,
            delay: Math.min(index, 10) * 35,
            easing: EASE,
            fill: "backwards",
          }
        );
      } else if (before) {
        const dx = before.x - after.x;
        const dy = before.y - after.y;
        if (dx !== 0 || dy !== 0) {
          item.animate(
            [
              { transform: `translate(${dx}px, ${dy}px)` },
              { transform: "none" },
            ],
            { duration: 500, easing: EASE }
          );
        }
      } else {
        item.animate(
          [
            { opacity: 0, transform: "scale(0.96)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 400, easing: EASE }
        );
      }
    });
  });

  return React.createElement(Tag, { ref, className }, children);
}

/**
 * Sliding active indicator behind pill/tab links. Children are server links;
 * the active one carries aria-current. Without JS the server-rendered active
 * background remains; with JS the indicator takes over and slides.
 */
export function SlideIndicator({
  children,
  className,
  variant = "pill",
}: {
  children: React.ReactNode;
  className?: string;
  variant?: "pill" | "tab";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);
  const reduced = useReducedMotion();

  useIsoLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const measure = () => {
      const active = root.querySelector<HTMLElement>("[aria-current]");
      if (!active) {
        setBox((prev) => (prev == null ? prev : null));
        return;
      }
      const next = {
        x: active.offsetLeft,
        y: active.offsetTop,
        w: active.offsetWidth,
        h: active.offsetHeight,
      };
      setBox((prev) =>
        prev &&
        prev.x === next.x &&
        prev.y === next.y &&
        prev.w === next.w &&
        prev.h === next.h
          ? prev
          : next
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  });

  return (
    <div
      ref={ref}
      data-slide-ready={box ? "true" : undefined}
      className={cn("relative", className)}
    >
      {box && (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-0 left-0",
            variant === "pill"
              ? "rounded-full bg-[var(--v2-ink)]"
              : "bg-[var(--accent)]"
          )}
          style={{
            width: box.w,
            height: variant === "pill" ? box.h : 2,
            transform: `translate(${box.x}px, ${
              variant === "pill" ? box.y : box.y + box.h - 2
            }px)`,
            transition: reduced
              ? "none"
              : `transform 260ms ${EASE}, width 260ms ${EASE}`,
          }}
        />
      )}
      {children}
    </div>
  );
}

/** Segmented reach indicator; segments fill in sequence on entry/change. */
export function AnimatedSegments({
  value,
  max,
  rank,
}: {
  value: number;
  max: number;
  rank?: number;
}) {
  // Figma Top 10 Scale is a coarse rank tier (1: 5 bars, 2-5: 4, 6-10: 3),
  // not linear reach share — HCM/Hanoi dwarf the rest, linear would read 5/5/1/1/1.
  const filled =
    rank != null
      ? rank <= 1
        ? 5
        : rank <= 5
          ? 4
          : 3
      : max > 0
        ? Math.max(1, Math.round((value / max) * 5))
        : 0;
  const [shown, setShown] = useState<number | null>(null);
  const reduced = useReducedMotion();

  useIsoLayoutEffect(() => {
    if (reduced) {
      setShown(filled);
      return;
    }
    if (shown == null) {
      setShown(0);
      const raf = requestAnimationFrame(() =>
        requestAnimationFrame(() => setShown(filled))
      );
      return () => cancelAnimationFrame(raf);
    }
    setShown(filled);
  }, [filled, reduced]);

  const current = shown ?? filled;
  return (
    <span aria-hidden="true" className="flex w-[127px] shrink-0 gap-1 max-sm:w-[96px]">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className={cn(
            "h-2 min-w-0 flex-1 rounded-full transition-colors duration-500",
            i < current ? "bg-[var(--accent)]" : "bg-[var(--v2-border)]"
          )}
          style={{ transitionDelay: `${i * 45}ms` }}
        />
      ))}
    </span>
  );
}

export interface TrendBar {
  period: string;
  label: string;
  title: string;
  value: number;
  // Latest period reads darkest; earlier periods step down (Figma trend).
  tone?: "latest" | "earlier";
  // Click layer: real bars link to the pinned-period URL (toggle). The chart
  // itself is never locked; guest history locks on the timeline axis below.
  href?: string;
  selected?: boolean;
  ariaLabel?: string;
  // Guest illustrative history column: blurred shape only, carries no value.
  illustrative?: boolean;
  heightPct?: number;
}

/** Explorer trend columns: grow on entry, morph height on filter change. */
export function TrendBars({
  bars,
  max,
  ariaLabel,
}: {
  bars: TrendBar[];
  max: number;
  ariaLabel: string;
}) {
  const [grown, setGrown] = useState(false);
  const reduced = useReducedMotion();

  useIsoLayoutEffect(() => {
    if (reduced) {
      setGrown(true);
      return;
    }
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setGrown(true))
    );
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  return (
    <div
      className="mt-4 flex h-64 items-end justify-between gap-1 border-b border-[var(--v2-border)] bg-[repeating-linear-gradient(to_top,transparent_0,transparent_calc(25%-1px),var(--v2-border)_calc(25%-1px),var(--v2-border)_25%)] px-2 md:gap-1.5"
      role="group"
      aria-label={ariaLabel}
    >
      {bars.map((bar, index) => {
        const pct = bar.illustrative
          ? (bar.heightPct ?? 68)
          : bar.value > 0 && max > 0
            ? Math.max(2, (bar.value / max) * 100)
            : 0;
        const column = (
          <div
            className={cn(
              "w-full rounded-t transition-[opacity,box-shadow] duration-300",
              bar.illustrative
                ? "bg-[#c96a66] opacity-60 blur-[4px]"
                : bar.value > 0
                  ? bar.tone === "earlier"
                    ? "bg-[#d06965]"
                    : "bg-[var(--accent)]"
                  : "bg-[var(--border-strong)]",
              bar.selected &&
                "shadow-[inset_0_0_0_2px_var(--v2-ink)] brightness-110"
            )}
            style={{
              ...(bar.illustrative
                ? {
                    maskImage:
                      "linear-gradient(to bottom, black 65%, transparent 100%)",
                    WebkitMaskImage:
                      "linear-gradient(to bottom, black 65%, transparent 100%)",
                  }
                : {}),
              height: grown ? (pct > 0 ? `${pct}%` : "3px") : "0%",
              transition: reduced
                ? "none"
                : `height 550ms ${EASE} ${Math.min(index, 14) * 25}ms, box-shadow 300ms ${EASE}`,
            }}
          />
        );
        const columnClass = cn(
          "flex h-full min-w-0 max-w-[110px] flex-1 items-end rounded-t px-px",
          bar.href &&
            "cursor-pointer hover:bg-[var(--v2-region-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
          bar.selected && "bg-[var(--v2-region-card)]"
        );
        if (bar.href) {
          return (
            <a
              key={`${bar.period}-${index}`}
              href={bar.href}
              title={bar.title || undefined}
              aria-label={bar.ariaLabel}
              aria-current={bar.selected ? "true" : undefined}
              className={columnClass}
            >
              {column}
            </a>
          );
        }
        return (
          <div
            key={`${bar.period}-${index}`}
            title={bar.illustrative ? undefined : bar.title || undefined}
            aria-hidden={bar.illustrative || undefined}
            className={columnClass}
          >
            {column}
          </div>
        );
      })}
    </div>
  );
}


/** Guest timeline axis: chart stays unlocked, history locks on the axis. */
export function TrendTimeline({
  lockedLabels,
  allowedLabels,
  ariaLabel,
  leadSource,
}: {
  lockedLabels: string[];
  allowedLabels: string[];
  ariaLabel: string;
  leadSource: string;
}) {
  return (
    <div className="aw-num mt-2 flex items-stretch gap-0 text-xs">
      <button
        type="button"
        aria-label={ariaLabel}
        title={ariaLabel}
        onClick={() =>
          window.dispatchEvent(
            new CustomEvent("awing:open-lead-form", {
              detail: { source: leadSource },
            })
          )
        }
        className="flex min-h-11 flex-[5] cursor-pointer items-center justify-between gap-1 border-t border-dashed border-[var(--border-strong)] pr-2 text-[var(--v2-muted)] opacity-60 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        {lockedLabels.map((label, i) => (
          <span key={`${label}-${i}`} className="hidden items-center gap-1 sm:inline-flex">
            {i === 0 && <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
            {label}
          </span>
        ))}
        <Lock className="h-3.5 w-3.5 shrink-0 sm:hidden" aria-hidden="true" />
      </button>
      <span aria-hidden="true" className="relative mx-1 w-px shrink-0 bg-[var(--accent)]">
        <span className="absolute top-0 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)]" />
      </span>
      <div className="flex min-h-11 flex-[2] items-center justify-between gap-1 pl-2 font-bold text-[var(--v2-ink)]">
        {allowedLabels.map((label, i) => (
          <span key={`${label}-${i}`}>{label}</span>
        ))}
      </div>
    </div>
  );
}

/** Crossfade wrapper: remounts with a fade when `changeKey` changes. */
export function Crossfade({
  changeKey,
  children,
  className,
}: {
  changeKey: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span key={changeKey} className={cn("aw-v2-crossfade", className)}>
      {children}
    </span>
  );
}

/**
 * Pending dim while a filter navigation is in flight: clicking an in-page
 * network filter link dims data blocks until the URL settles, so the old
 * data stays visible (no white flash) and then interpolates to the new.
 */
export function MotionScope({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pendingFor, setPendingFor] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const urlKey = `${pathname}?${searchParams.toString()}`;
  const pending = pendingFor != null && pendingFor === urlKey;

  useEffect(() => {
    const root = ref.current;
    if (!root || reduced) return;
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest?.("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href") ?? "";
      if (!href.includes("/network")) return;
      const url = new URL(href, window.location.href);
      if (
        url.pathname === window.location.pathname &&
        url.search !== window.location.search
      ) {
        setPendingFor(urlKey);
        window.setTimeout(() => setPendingFor(null), 4000);
      }
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [reduced, urlKey]);

  return (
    <div
      ref={ref}
      data-motion-pending={pending ? "true" : undefined}
      className="contents"
    >
      {children}
    </div>
  );
}

/** Daily line chart (Explorer 3-month frame, account): polyline + area, pin on click. */
export function TrendLine({
  points,
  max,
  ariaLabel,
}: {
  points: { period: string; label: string; title: string; value: number; href?: string; selected?: boolean }[];
  max: number;
  ariaLabel: string;
}) {
  const reduced = useReducedMotion();
  const [drawn, setDrawn] = useState(false);
  useIsoLayoutEffect(() => {
    if (reduced) { setDrawn(true); return; }
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setDrawn(true)));
    return () => cancelAnimationFrame(raf);
  }, [reduced]);
  const W = 1000, H = 256, PAD = 8;
  const coords = points.map((p, i) => [
    PAD + (points.length > 1 ? (i / (points.length - 1)) * (W - PAD * 2) : W / 2),
    H - PAD - (max > 0 ? (p.value / max) * (H - PAD * 2) : 0),
  ] as const);
  const line = coords.map(([x, y]) => `${x},${y}`).join(" ");
  const area = coords.length ? `${PAD},${H - PAD} ${line} ${W - PAD},${H - PAD}` : "";
  return (
    <div className="relative mt-4 h-64 border-b border-[var(--v2-border)] bg-[repeating-linear-gradient(to_top,transparent_0,transparent_calc(25%-1px),var(--v2-border)_calc(25%-1px),var(--v2-border)_25%)]" role="group" aria-label={ariaLabel}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <polygon points={area} fill="var(--accent)" opacity={drawn ? 0.12 : 0} style={{ transition: reduced ? "none" : `opacity 600ms ${EASE}` }} />
        <polyline points={line} fill="none" stroke="var(--accent)" strokeWidth="2.5" vectorEffect="non-scaling-stroke"
          style={{ clipPath: drawn ? "inset(0 0 0 0)" : "inset(0 100% 0 0)", transition: reduced ? "none" : `clip-path 600ms ${EASE}` }} />
      </svg>
      {points.map((p, i) => {
        const [x, y] = coords[i];
        const dot = (
          <span className={cn("block rounded-full border-2 border-white bg-[var(--accent)]", p.selected ? "h-3.5 w-3.5" : "h-2 w-2 opacity-0 group-hover:opacity-100")} />
        );
        const style = { left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` } as React.CSSProperties;
        return p.href ? (
          <a key={`${p.period}-${i}`} href={p.href} title={p.title} aria-label={p.title}
            className="group absolute flex h-11 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center focus-visible:outline-2 focus-visible:outline-[var(--accent)]" style={style}>{dot}</a>
        ) : (
          <span key={`${p.period}-${i}`} title={p.title} className="group absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center" style={style}>{dot}</span>
        );
      })}
    </div>
  );
}
