"use client";

import React, { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export type ButtonVariant =
  | "cta"
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "link"
  | "product"
  | "inverse"
  | "on-dark";

export type ButtonSize = "sm" | "md" | "lg";

export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  const baseStyles =
    "inline-flex items-center justify-center font-bold rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:opacity-45 disabled:cursor-not-allowed select-none cursor-pointer no-underline";

  const variantStyles: Record<ButtonVariant, string> = {
    cta: "bg-[#c13732] text-white hover:bg-[#891e16] active:bg-[#63130d] border-2 border-transparent shadow-sm",
    primary:
      "bg-[#c13732] text-white hover:bg-[#891e16] active:bg-[#63130d] border-2 border-transparent shadow-sm",
    secondary:
      "bg-transparent text-[var(--ink)] border border-[var(--border-strong)] hover:border-[var(--accent)] hover:text-[var(--link)]",
    outline:
      "border border-[var(--border-strong)] bg-transparent text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--surface-subtle)]",
    ghost:
      "bg-transparent text-[var(--ink)] hover:bg-[var(--surface-subtle)] border-2 border-transparent",
    link: "bg-transparent text-[var(--link)] hover:underline p-0 rounded-sm border-0 min-h-0",
    product:
      "bg-[var(--product)] text-[var(--on-product)] hover:brightness-95 border-2 border-transparent shadow-sm",
    inverse: "bg-white text-[#891e16] hover:bg-[#f2f2f2] border-2 border-transparent shadow-sm",
    "on-dark":
      "bg-transparent text-white border border-white/70 hover:bg-white/10 hover:border-white",
  };

  const sizeStyles: Record<ButtonSize, string> = {
    sm: "text-sm leading-5 px-4 min-h-[36px] gap-1.5",
    md: "text-[15px] leading-5 px-6 min-h-[44px] gap-2",
    lg: "text-base leading-6 px-7 min-h-[48px] gap-2.5",
  };

  return cn(baseStyles, variantStyles[variant], variant !== "link" && sizeStyles[size], className);
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      type = "button",
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        className={buttonVariants({ variant, size, className })}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
        {!isLoading && leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>}
        <span>{children}</span>
        {!isLoading && rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = "Button";
