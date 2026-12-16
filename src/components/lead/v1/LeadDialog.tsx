"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { LeadForm } from "./LeadForm";

interface LeadDialogValue {
  openLeadForm: (source?: string) => void;
}

const LeadDialogContext = createContext<LeadDialogValue>({ openLeadForm: () => {} });

export function useLeadDialog() {
  return useContext(LeadDialogContext);
}

export function LeadDialogProvider({ children }: { children: React.ReactNode }) {
  const [source, setSource] = useState<string | null>(null);
  const openLeadForm = useCallback((nextSource = "network") => setSource(nextSource), []);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ source?: string }>).detail;
      openLeadForm(detail?.source);
    };
    window.addEventListener("awing:open-lead-form", handler);
    return () => window.removeEventListener("awing:open-lead-form", handler);
  }, [openLeadForm]);

  return (
    <LeadDialogContext.Provider value={{ openLeadForm }}>
      {children}
      <Modal
        isOpen={source !== null}
        onClose={() => setSource(null)}
        maxWidth="md"
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto max-sm:h-[calc(100dvh-2rem)] max-sm:max-w-none"
      >
        {source !== null && <LeadForm source={source} onClose={() => setSource(null)} />}
      </Modal>
    </LeadDialogContext.Provider>
  );
}

export function UnlockButton({ source = "network" }: { source?: string }) {
  const t = useTranslations("lead");
  const { openLeadForm } = useLeadDialog();
  return (
    <Button type="button" variant="secondary" onClick={() => openLeadForm(source)}>
      {t("unlockButton")}
    </Button>
  );
}
