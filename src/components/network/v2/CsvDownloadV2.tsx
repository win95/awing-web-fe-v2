"use client";

import React from "react";
import { Download } from "lucide-react";

// Client-side CSV download from rows already rendered (v2 styling).
export function CsvDownloadV2({
  filename,
  label,
  headers,
  rows,
}: {
  filename: string;
  label: string;
  headers: string[];
  rows: (string | number)[][];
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
      className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-bold whitespace-nowrap text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );
}
