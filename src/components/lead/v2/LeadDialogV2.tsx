"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import { LeadFormV2 } from "./LeadFormV2";

interface LeadDialogV2Value {
  openLeadForm: (source?: string) => void;
}

const LeadDialogV2Context = createContext<LeadDialogV2Value>({ openLeadForm: () => {} });

export function useLeadDialogV2() {
  return useContext(LeadDialogV2Context);
}

export function LeadDialogProviderV2({ children }: { children: React.ReactNode }) {
  const [source, setSource] = useState<string | null>(null);
  const openLeadForm = useCallback((nextSource = "network-v2") => setSource(nextSource), []);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ source?: string }>).detail;
      openLeadForm(detail?.source);
    };
    window.addEventListener("awing:open-lead-form", handler);
    return () => window.removeEventListener("awing:open-lead-form", handler);
  }, [openLeadForm]);

  return (
    <LeadDialogV2Context.Provider value={{ openLeadForm }}>
      {children}
      <Modal
        isOpen={source !== null}
        onClose={() => setSource(null)}
        maxWidth="md"
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto max-sm:h-[calc(100dvh-2rem)] max-sm:max-w-none"
      >
        {source !== null && <LeadFormV2 source={source} onClose={() => setSource(null)} />}
      </Modal>
    </LeadDialogV2Context.Provider>
  );
}

// Red pill CTA (Figma) that opens the v2 lead modal.
export function LeadCtaButton({
  source = "network-v2",
  label,
  variant = "solid",
  className,
}: {
  source?: string;
  label: string;
  variant?: "solid" | "text" | "light";
  className?: string;
}) {
  const { openLeadForm } = useLeadDialogV2();
  return (
    <button
      type="button"
      onClick={() => openLeadForm(source)}
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 text-sm font-bold whitespace-nowrap",
        variant === "solid"
          ? "rounded-full bg-[var(--accent)] px-6 text-white transition-colors hover:bg-[var(--accent-hover)]"
          : variant === "light"
            ? "rounded-full bg-white px-6 text-[var(--v2-ink)] transition-colors hover:bg-white/90"
            : "text-[var(--accent)] hover:underline",
        className
      )}
    >
      {label}
      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
