"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Link2, X } from "lucide-react";
import { useLeadDialogV2 } from "@/components/lead/v2/LeadDialogV2";
import { cn } from "@/lib/utils";

// Shared click layer for Network V2 data cells (Wave 1+2): one popover
// mechanism everywhere — anchored popover on desktop, bottom sheet on
// mobile — with Escape / click-outside close and focus return to trigger.

const PopoverCloseContext = createContext<() => void>(() => {});

export function DataPopover({
  trigger,
  triggerClassName,
  wrapperClassName,
  ariaLabel,
  title,
  closeLabel,
  align = "left",
  defaultOpen = false,
  dataFlipKey,
  children,
}: {
  trigger: React.ReactNode;
  triggerClassName?: string;
  wrapperClassName?: string;
  ariaLabel?: string;
  title: string;
  closeLabel: string;
  align?: "left" | "right";
  defaultOpen?: boolean;
  dataFlipKey?: string | number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const interactedRef = useRef(false);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    if (interactedRef.current) closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  return (
    <div
      data-flip-key={dataFlipKey}
      className={cn("relative", wrapperClassName)}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => {
          interactedRef.current = true;
          setOpen((value) => !value);
        }}
        className={cn(
          "cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
          triggerClassName
        )}
      >
        {trigger}
      </button>
      {open && (
        <PopoverCloseContext.Provider value={() => close(false)}>
          <button
            type="button"
            aria-label={closeLabel}
            tabIndex={-1}
            onClick={() => close()}
            className="fixed inset-0 z-40 cursor-default bg-black/40 sm:bg-transparent"
          />
          <div
            role="dialog"
            aria-label={title}
            className={cn(
              "aw-v2-pop fixed inset-x-3 bottom-3 z-50 max-h-[82dvh] overflow-y-auto rounded-[20px] border border-[var(--v2-border)] bg-[var(--surface)] p-5 text-left shadow-2xl",
              "sm:absolute sm:inset-x-auto sm:bottom-auto sm:top-full sm:mt-2 sm:max-h-none sm:w-[min(350px,90vw)] sm:overflow-visible",
              align === "right" ? "sm:right-0" : "sm:left-0"
            )}
          >
            <button
              ref={closeRef}
              type="button"
              aria-label={closeLabel}
              onClick={() => close()}
              className="absolute top-2 right-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[var(--v2-muted)] hover:bg-[var(--v2-region-card)] hover:text-[var(--v2-ink)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {children}
          </div>
        </PopoverCloseContext.Provider>
      )}
    </div>
  );
}

// Lead CTA inside a popover: closes the popover, then opens the lead modal
// with the contextual source (province / category / partner scope).
export function PopoverLeadButton({
  source,
  label,
  className,
}: {
  source: string;
  label: string;
  className?: string;
}) {
  const close = useContext(PopoverCloseContext);
  const { openLeadForm } = useLeadDialogV2();
  return (
    <button
      type="button"
      onClick={() => {
        close();
        openLeadForm(source);
      }}
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-sm font-bold whitespace-nowrap text-white transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
        className
      )}
    >
      {label}
      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

// Copy a deep link (path) with short "copied" feedback.
export function CopyLinkButton({
  href,
  label,
  copiedLabel,
  className,
}: {
  href: string;
  label: string;
  copiedLabel: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    []
  );

  const copy = async () => {
    const url = new URL(href, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const area = document.createElement("textarea");
      area.value = url;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-bold text-[var(--accent)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
        className
      )}
    >
      {copied ? (
        <Check className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Link2 className="h-4 w-4" aria-hidden="true" />
      )}
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </button>
  );
}

export interface PartnerStat {
  label: string;
  value: string;
}

// Shared brand/partner panel: Overview logo chips and Explorer partner rows
// open the same panel; only API-returned fields are shown (server formats).
export function PartnerPanel({
  name,
  subtitle,
  logoUrl,
  stats,
  trigger,
  triggerClassName,
  wrapperClassName,
  ariaLabel,
  closeLabel,
  copyHref,
  copyLabel,
  copiedLabel,
  explorerHref,
  explorerLabel,
  leadSource,
  leadLabel,
  defaultOpen = false,
  dataFlipKey,
}: {
  name: string;
  subtitle?: string | null;
  logoUrl?: string | null;
  stats: PartnerStat[];
  trigger: React.ReactNode;
  triggerClassName?: string;
  wrapperClassName?: string;
  ariaLabel: string;
  closeLabel: string;
  copyHref: string;
  copyLabel: string;
  copiedLabel: string;
  explorerHref?: string;
  explorerLabel?: string;
  leadSource: string;
  leadLabel: string;
  defaultOpen?: boolean;
  dataFlipKey?: string | number;
}) {
  return (
    <DataPopover
      trigger={trigger}
      triggerClassName={triggerClassName}
      wrapperClassName={wrapperClassName}
      ariaLabel={ariaLabel}
      title={name}
      closeLabel={closeLabel}
      defaultOpen={defaultOpen}
      dataFlipKey={dataFlipKey}
    >
      <div className="pr-10">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- Strapi media logo, host from env
          <img
            src={logoUrl}
            alt=""
            className="max-h-10 w-auto max-w-[180px] object-contain object-left"
            loading="lazy"
          />
        ) : null}
        <h3 className="mt-1 mb-0 text-xl leading-snug font-bold text-[var(--v2-ink)]">
          {name}
        </h3>
        {subtitle ? (
          <p className="mt-1 mb-0 text-sm text-[var(--v2-muted)]">{subtitle}</p>
        ) : null}
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        {stats.map((stat) => (
          <div key={stat.label} className="min-w-0">
            <dd className="aw-num m-0 text-base font-bold break-words text-[var(--v2-ink)]">
              {stat.value}
            </dd>
            <dt className="mt-0.5 text-xs text-[var(--v2-muted)]">{stat.label}</dt>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <PopoverLeadButton source={leadSource} label={leadLabel} />
        {explorerHref && explorerLabel ? (
          <Link
            href={explorerHref}
            className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[var(--v2-ink)] no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            {explorerLabel}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : null}
        <CopyLinkButton href={copyHref} label={copyLabel} copiedLabel={copiedLabel} />
      </div>
    </DataPopover>
  );
}
