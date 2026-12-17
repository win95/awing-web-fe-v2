"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowUpRight, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

// Login popup (Figma Đăng nhập / Desktop|Tablet|Mobile / Light — Popup mở).
// TEMP login form when enabled server-side; otherwise Keycloak redirect.
export function LoginPopup({
  locale,
  open,
  onClose,
  tempEnabled = false,
}: {
  locale: string;
  open: boolean;
  onClose: () => void;
  tempEnabled?: boolean;
}) {
  const t = useTranslations("login");
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showAccount, setShowAccount] = useState(false);

  // TEMP login submit posts to server route that sets httpOnly session cookie.
  async function submitLogin(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError(false);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) throw new Error("invalid");
      onClose(); router.refresh();
    } catch { setError(true); } finally { setBusy(false); }
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  const benefits = [t("benefit1"), t("benefit2"), t("benefit3")];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("login")}
      className="fixed inset-0 z-[90] flex items-end justify-center bg-black/55 p-3 sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative grid max-h-[calc(100dvh-24px)] w-full max-w-[420px] overflow-y-auto rounded-[24px] bg-white shadow-2xl md:max-w-[760px] md:grid-cols-2 lg:max-w-[840px]"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Brand panel: top on mobile, left on tablet/desktop */}
        <div className="relative overflow-hidden bg-[linear-gradient(135deg,#1a1a1c_20%,#7a1d1a_70%,#c13732_110%)] p-7 text-white md:flex md:flex-col md:p-9">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -bottom-28 text-[300px] leading-none font-bold text-white opacity-10 select-none"
          >
            A
          </span>
          <Logo tone="white" width={120} />
          <h2 className="relative mt-6 mb-0 max-w-[320px] text-[30px] leading-[1.15] font-medium tracking-tight md:mt-14 md:text-[40px]">
            {t("headline")}
          </h2>
          <p className="relative mt-4 mb-0 max-w-[340px] text-[15px] leading-6 text-white/85">{t("sub")}</p>
          <ul className="relative mt-auto hidden list-none space-y-3 p-0 pt-10 md:block">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex items-center gap-2.5 text-sm">
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                {benefit}
              </li>
            ))}
          </ul>
        </div>

        {/* Action panel */}
        <div className="relative p-7 md:p-9">
          <div className="flex items-start justify-between gap-4">
            <p className="m-0 pt-2 text-[13px] font-medium text-[var(--accent)]">{t("eyebrow")}</p>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("close")}
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-white text-[var(--ink)] hover:border-[var(--ink)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <h2 className="mt-4 mb-0 text-[32px] leading-[1.15] font-medium tracking-tight text-[var(--ink)]">
            {t("title")}
          </h2>
          <p className="mt-3 mb-0 text-[15px] leading-6 text-[var(--ink-muted)]">{t("desc")}</p>
          <button type="button" onClick={() => { window.location.href = "/api/backend/api/auth/keycloak?kc_idp_hint=google"; }} className="mt-7 flex h-[56px] w-full cursor-pointer items-center justify-center gap-3 rounded-full border-0 bg-[var(--accent)] text-base font-bold text-white hover:opacity-90">
            <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm font-bold text-[var(--accent)]">G</span>
            {t("google")}
          </button>
          <div className="my-5 flex items-center gap-3 text-sm text-[var(--ink-muted)]"><span className="h-px flex-1 bg-[var(--border)]" />{t("or")}<span className="h-px flex-1 bg-[var(--border)]" /></div>
          <button type="button" aria-expanded={showAccount} onClick={() => setShowAccount((v) => !v)} className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-white text-[15px] font-medium text-[var(--ink)] hover:border-[var(--ink)]">
            {t("accountToggle")}
            <span aria-hidden="true" className={`transition-transform ${showAccount ? "rotate-180" : ""}`}>▾</span>
          </button>
          {showAccount && (
          <form onSubmit={submitLogin} className="mt-4 space-y-3">
              <label className="block text-sm font-bold">{t("email")}
                <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 h-[52px] w-full rounded-full border border-[var(--border-strong)] px-5 text-[15px] font-normal outline-none focus:border-[var(--accent)]" />
              </label>
              <label className="block text-sm font-bold">{t("password")}
                <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 h-[52px] w-full rounded-full border border-[var(--border-strong)] px-5 text-[15px] font-normal outline-none focus:border-[var(--accent)]" />
              </label>
              {error && <p role="alert" className="m-0 text-sm font-bold text-[var(--accent)]">{t("invalid")}</p>}
              <button type="submit" disabled={busy} className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-[var(--accent)] text-[15px] font-bold text-white hover:opacity-90 disabled:opacity-60">
                {t("login")}<ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          )}
          <div className="my-7 border-t border-[var(--border)]" />
          <Link
            href={`/${locale}/contact`}
            onClick={onClose}
            className="mt-5 flex h-[52px] items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] text-[15px] font-medium text-[var(--ink)] no-underline hover:border-[var(--ink)]"
          >
            {t("contact")}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
