import React from "react";
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AlertProps {
  tone?: "info" | "success" | "warning" | "error";
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function Alert({ tone = "info", title, children, className }: AlertProps) {
  const styles = {
    info: {
      wrap: "bg-[var(--status-info-bg)] text-[var(--status-info)] border-[var(--status-info)]/30",
      Icon: Info,
    },
    success: {
      wrap: "bg-[var(--status-success-bg)] text-[var(--status-success)] border-[var(--status-success)]/30",
      Icon: CheckCircle2,
    },
    warning: {
      wrap: "bg-[var(--status-warning-bg)] text-[var(--status-warning)] border-[var(--status-warning)]/30",
      Icon: AlertTriangle,
    },
    error: {
      wrap: "bg-[var(--status-error-bg)] text-[var(--status-error)] border-[var(--status-error)]/30",
      Icon: AlertCircle,
    },
  }[tone];

  const IconComponent = styles.Icon;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-[var(--radius-sm)] border px-4 py-3 text-sm leading-5",
        styles.wrap,
        className
      )}
    >
      <IconComponent className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <strong className="block font-bold">{title}</strong>}
        <div className="text-[var(--ink)]">{children}</div>
      </div>
    </div>
  );
}
