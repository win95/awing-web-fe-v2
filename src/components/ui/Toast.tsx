"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextType {
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, "id">) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, "id">) => {
      const id = Math.random().toString(36).substring(7);
      const newToast: ToastMessage = { ...toast, id };
      setToasts((prev) => [...prev, newToast]);

      const duration = toast.duration ?? 4000;
      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      {/* Toast viewport container */}
      <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex max-w-sm flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "animate-in slide-in-from-bottom-5 pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-lg transition-all",
              t.type === "success" && "border-emerald-200 bg-emerald-50 text-emerald-900",
              t.type === "error" && "border-red-200 bg-red-50 text-red-900",
              t.type === "warning" && "border-amber-200 bg-amber-50 text-amber-900",
              t.type === "info" && "border-blue-200 bg-blue-50 text-blue-900"
            )}
          >
            {t.type === "success" && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
            {t.type === "error" && <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />}
            {t.type === "warning" && <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />}
            {t.type === "info" && <Info className="h-5 w-5 shrink-0 text-blue-600" />}

            <div className="flex-1 text-left">
              <h5 className="text-sm font-semibold">{t.title}</h5>
              {t.message && <p className="mt-0.5 text-xs opacity-90">{t.message}</p>}
            </div>

            <button
              onClick={() => removeToast(t.id)}
              className="rounded p-0.5 text-neutral-400 transition-colors hover:text-neutral-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
