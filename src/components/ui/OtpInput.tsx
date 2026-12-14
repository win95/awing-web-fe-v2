"use client";

import React, { useRef } from "react";
import { cn } from "@/lib/utils";

export interface OtpInputProps {
  value: string;
  onChange: (code: string) => void;
  length?: number;
  error?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * 6-digit OTP Input per AWING DS 1.3 (supports auto-advance, backspace, and paste)
 */
export function OtpInput({
  value,
  onChange,
  length = 6,
  error,
  disabled = false,
  className,
}: OtpInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || "");

  const updateDigit = (index: number, nextChar: string) => {
    const cleaned = nextChar.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      onChange(next.join(""));
      return;
    }

    // Handle multi-char paste or autofill
    if (cleaned.length > 1) {
      const next = Array.from({ length }, (_, idx) => cleaned[idx] || digits[idx] || "");
      onChange(next.join("").slice(0, length));
      const focusIdx = Math.min(length - 1, cleaned.length);
      refs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned[0];
    onChange(next.join(""));
    if (index < length - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      refs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < length - 1) {
      e.preventDefault();
      refs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!text) return;
    e.preventDefault();
    onChange(text.slice(0, length));
    const focusIdx = Math.min(length - 1, text.length);
    refs.current[focusIdx]?.focus();
  };

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className={cn("flex gap-2", error && "aw-otp--error")} role="group" aria-label="Mã OTP">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={1}
            disabled={disabled}
            value={digit}
            aria-label={`Chữ số thứ ${index + 1}`}
            onChange={(e) => updateDigit(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            className={cn(
              "aw-num h-14 w-11 rounded-[var(--radius-sm)] border bg-[var(--input-bg)] text-center text-2xl font-bold text-[var(--ink)] transition-colors outline-none focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)] sm:w-12",
              error ? "border-2 border-[var(--status-error)]" : "border-[var(--border-strong)]"
            )}
          />
        ))}
      </div>
      {error && <p className="m-0 text-xs font-semibold text-[var(--status-error)]">{error}</p>}
    </div>
  );
}
