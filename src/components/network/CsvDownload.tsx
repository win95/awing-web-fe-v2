"use client";

import React from "react";
import { Download } from "lucide-react";
import { cn } from "@/lib/utils";

// Client-side CSV download built from rows already rendered on the page.
export function CsvDownload({
  filename,
  label,
  headers,
  rows,
  className,
}: {
  filename: string;
  label: string;
  headers: string[];
  rows: (string | number)[][];
  className?: string;
}) {
  const onClick = () => {
    const escape = (cell: string | number) => `"${String(cell).replaceAll('"', '""')}"`;
    const csv = [headers, ...rows].map((row) => row.map(escape).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-bold whitespace-nowrap text-[var(--ink)] transition-colors hover:border-[var(--ink)]",
        className
      )}
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );
}
