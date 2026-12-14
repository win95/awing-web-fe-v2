import React from "react";
import Image from "next/image";
import { BRAND_ASSETS, type ContactIconKey } from "@/lib/brand-assets";
import { cn } from "@/lib/utils";

export interface ContactLineProps {
  icon: ContactIconKey;
  label?: string;
  children: React.ReactNode;
  className?: string;
}

export function ContactLine({ icon, label, children, className }: ContactLineProps) {
  return (
    <div className={cn("flex items-start gap-2.5 text-sm leading-5 text-[var(--ink)]", className)}>
      <Image
        src={BRAND_ASSETS.contact[icon]}
        alt=""
        width={16}
        height={16}
        className="mt-0.5 h-4 w-4 shrink-0 object-contain"
      />
      <div className="min-w-0">
        {label && <strong className="mr-1.5 font-bold">{label}:</strong>}
        <span>{children}</span>
      </div>
    </div>
  );
}
