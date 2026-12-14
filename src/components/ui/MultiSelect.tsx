"use client";

import React, { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { X, ChevronDown, Check } from "lucide-react";

export interface MultiSelectOption {
  value: string;
  label: string;
}

export interface MultiSelectProps {
  label?: string;
  error?: string;
  helperText?: string;
  options: MultiSelectOption[];
  value: string[];
  onChange: (selected: string[]) => void;
  placeholder?: string;
  className?: string;
}

export function MultiSelect({
  label,
  error,
  helperText,
  options,
  value,
  onChange,
  placeholder = "Chọn các mục...",
  className,
}: MultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleOption = (optionValue: string) => {
    if (value.includes(optionValue)) {
      onChange(value.filter((v) => v !== optionValue));
    } else {
      onChange([...value, optionValue]);
    }
  };

  const removeOption = (optionValue: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(value.filter((v) => v !== optionValue));
  };

  return (
    <div className="w-full space-y-1.5 text-left" ref={containerRef}>
      {label && <label className="block text-sm font-medium text-neutral-700">{label}</label>}
      <div className="relative">
        <div
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            "flex min-h-[42px] w-full cursor-pointer flex-wrap items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 pr-8 text-sm transition-colors focus-within:border-red-500 focus-within:ring-1 focus-within:ring-red-500",
            error && "border-red-500",
            className
          )}
        >
          {value.length === 0 ? (
            <span className="text-neutral-400">{placeholder}</span>
          ) : (
            value.map((val) => {
              const opt = options.find((o) => o.value === val);
              return (
                <span
                  key={val}
                  className="inline-flex items-center gap-1 rounded bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-800"
                >
                  {opt ? opt.label : val}
                  <button
                    type="button"
                    onClick={(e) => removeOption(val, e)}
                    className="hover:text-red-600 focus:outline-none"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              );
            })
          )}
          <div className="pointer-events-none absolute top-3 right-3 text-neutral-500">
            <ChevronDown className="h-4 w-4" />
          </div>
        </div>

        {isOpen && (
          <div className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
            {options.map((option) => {
              const isSelected = value.includes(option.value);
              return (
                <div
                  key={option.value}
                  onClick={() => toggleOption(option.value)}
                  className="flex cursor-pointer items-center justify-between px-3.5 py-2 text-sm text-neutral-800 hover:bg-neutral-50"
                >
                  <span>{option.label}</span>
                  {isSelected && <Check className="h-4 w-4 text-red-600" />}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {error ? (
        <p className="text-xs text-red-600">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-neutral-500">{helperText}</p>
      ) : null}
    </div>
  );
}
