"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { OtpInput } from "@/components/ui/OtpInput";

// Website 2.0 flow 03 "Tư vấn nhanh": info + consent -> validate -> OTP email
// -> success, continue exploring. Lead is not an account; OTP grants nothing,
// so no tier unlock and no data locking here.
type Step = "details" | "otp" | "success";
type FieldErrors = Partial<Record<string, string>>;

const INDUSTRIES = ["retail", "fmcg", "fnb", "finance", "telecom", "agency", "other"] as const;
const REGIONS = ["nationwide", "north", "central", "south"] as const;
const RESEND_COOLDOWN_SECONDS = 45;

interface ApiErrorBody {
  error?: { code?: string; message?: string; details?: Record<string, unknown> };
}

async function postJson(url: string, payload?: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown> & ApiErrorBody;
  return { ok: res.ok, status: res.status, data };
}

function normalizePhone(raw: string): string {
  const compact = raw.replace(/[\s.-]/g, "");
  if (compact.startsWith("0")) return `+84${compact.slice(1)}`;
  if (compact.startsWith("84")) return `+${compact}`;
  return compact;
}

export function LeadFormV2({
  source = "network-v2",
  onClose,
}: {
  source?: string;
  onClose?: () => void;
}) {
  const t = useTranslations("lead");
  const locale = useLocale();
  const [step, setStep] = useState<Step>("details");
  const [fields, setFields] = useState({
    email: "",
    fullName: "",
    company: "",
    phone: "",
  });
  const [industries, setIndustries] = useState<string[]>([]);
  const [regions, setRegions] = useState<string[]>([]);
  const [consentContact, setConsentContact] = useState(false);
  const [consentMarketing, setConsentMarketing] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [leadId, setLeadId] = useState<number | null>(null);
  const [code, setCode] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [wrongCount, setWrongCount] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const set = (key: keyof typeof fields) => (value: string) =>
    setFields((prev) => ({ ...prev, [key]: value }));
  const toggleIndustry = (code: string) =>
    setIndustries((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  const toggleRegion = (code: string) =>
    setRegions((prev) => {
      if (prev.includes(code)) return prev.filter((c) => c !== code);
      // nationwide loại trừ miền lẻ và ngược lại
      return code === "nationwide" ? ["nationwide"] : [...prev.filter((c) => c !== "nationwide"), code];
    });

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) next.email = t("errors.email");
    if (!fields.fullName.trim()) next.fullName = t("errors.fullName");
    if (!fields.company.trim()) next.company = t("errors.company");
    if (!/^\+[1-9]\d{7,14}$/.test(normalizePhone(fields.phone))) next.phone = t("errors.phone");
    if (!industries.length) next.industries = t("errors.industry");
    if (!regions.length) next.regions = t("errors.region");
    if (!consentContact) next.consent = t("errors.consent");
    return next;
  };

  const submitDetails = async (event: React.FormEvent) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    setFormError(null);
    const firstKey = Object.keys(next)[0];
    if (firstKey) {
      const el = formRef.current?.querySelector<HTMLElement>(`[name="${firstKey}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus();
      return;
    }
    setBusy(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const utm = Object.fromEntries(
        ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]
          .filter((key) => params.get(key))
          .map((key) => [key, params.get(key) as string])
      );
      const { ok, data } = await postJson("/api/leads", {
        name: fields.fullName.trim(),
        email: fields.email.trim(),
        phone: normalizePhone(fields.phone),
        company: fields.company.trim(),
        industries,
        regions,
        consentContact,
        consentMarketing,
        turnstileToken: null,
        utm: Object.keys(utm).length ? utm : undefined,
        source,
        language: locale,
      });
      if (!ok || typeof data.leadId !== "number") {
        setFormError(data.error?.message ?? t("errors.generic"));
        return;
      }
      setLeadId(data.leadId);
      setCode("");
      setWrongCount(0);
      setOtpError(null);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setStep("otp");
    } catch {
      setFormError(t("errors.generic"));
    } finally {
      setBusy(false);
    }
  };

  const submitOtp = async (event: React.FormEvent) => {
    event.preventDefault();
    if (leadId === null) return;
    if (!/^\d{6}$/.test(code)) {
      setOtpError(t("errors.otp"));
      return;
    }
    setBusy(true);
    setOtpError(null);
    try {
      const { ok, data } = await postJson(`/api/leads/${leadId}/verify`, { code });
      if (!ok) {
        const attemptsLeft = data.error?.details?.attemptsLeft;
        setWrongCount((count) => count + 1);
        setOtpError(
          typeof attemptsLeft === "number"
            ? t("errors.otpWrong", { attempts: attemptsLeft })
            : (data.error?.message ?? t("errors.generic"))
        );
        return;
      }
      setStep("success");
    } catch {
      setOtpError(t("errors.generic"));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (leadId === null || cooldown > 0) return;
    setBusy(true);
    setOtpError(null);
    try {
      const { ok, data } = await postJson(`/api/leads/${leadId}/resend`);
      if (!ok) {
        const retryAfter = data.error?.details?.retryAfter;
        if (typeof retryAfter === "number") setCooldown(retryAfter);
        setOtpError(data.error?.message ?? t("errors.generic"));
        return;
      }
      setWrongCount(0);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch {
      setOtpError(t("errors.generic"));
    } finally {
      setBusy(false);
    }
  };

  const header = (
    <>
      <p className="m-0 text-xs font-extrabold tracking-[0.14em] text-[var(--accent)]">
        {t("v2.eyebrow")}
      </p>
      <h3 className="mt-2 mb-0 text-[28px] leading-tight font-medium tracking-tight">
        {t("v2.title")}
      </h3>
    </>
  );

  if (step === "success") {
    return (
      <div className="text-left">
        {header}
        <CheckCircle2 className="mt-6 h-11 w-11 text-[var(--status-success)]" aria-hidden="true" />
        <h4 className="aw-h3 mt-3 mb-0">{t("v2.successTitle")}</h4>
        <p className="mt-2 mb-0 text-sm text-[var(--ink-muted)]">
          {t("v2.successDescription", { name: fields.fullName.trim() })}
        </p>
        <Button type="button" className="mt-6 w-full rounded-full" onClick={onClose}>
          {t("v2.continue")}
        </Button>
      </div>
    );
  }

  if (step === "otp") {
    return (
      <form onSubmit={submitOtp} noValidate className="text-left">
        {header}
        <h4 className="aw-h4 mt-5 mb-0">{t("v2.otpTitle")}</h4>
        <p className="mt-2 mb-0 text-sm text-[var(--ink-muted)]">
          {t("otpDescription", { email: fields.email.trim() })}
        </p>
        {wrongCount >= 3 && (
          <Alert tone="error" className="mt-4">
            {t("errors.otpLocked")}
          </Alert>
        )}
        <div className="mt-5">
          <OtpInput value={code} onChange={setCode} error={otpError ?? undefined} disabled={busy} />
        </div>
        <Button type="submit" className="mt-5 w-full rounded-full" disabled={busy}>
          {busy ? t("verifying") : t("verify")}
        </Button>
        <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm font-bold">
          <button
            type="button"
            onClick={() => setStep("details")}
            className="inline-flex items-center gap-1 text-[var(--ink-muted)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("v2.back")}
          </button>
          <button
            type="button"
            onClick={resend}
            disabled={busy || cooldown > 0}
            className="text-[var(--link)] disabled:cursor-not-allowed disabled:text-[var(--ink-muted)]"
          >
            {cooldown > 0 ? t("resendIn", { seconds: cooldown }) : t("resend")}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form ref={formRef} onSubmit={submitDetails} noValidate className="text-left">
      {header}
      <p className="mt-2 mb-0 text-sm text-[var(--ink-muted)]">{t("v2.description")}</p>
      <ul className="mt-4 mb-0 grid list-none gap-2 p-0 text-sm font-bold">
        {[t("v2.benefit1"), t("v2.benefit2"), t("v2.benefit3")].map((benefit) => (
          <li key={benefit} className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            {benefit}
          </li>
        ))}
      </ul>
      {formError && (
        <Alert tone="error" className="mt-4">
          {formError}
        </Alert>
      )}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Input
          name="fullName"
          autoComplete="name"
          label={t("fullName")}
          required
          value={fields.fullName}
          onChange={(e) => set("fullName")(e.target.value)}
          error={errors.fullName}
        />
        <Input
          name="email"
          type="email"
          autoComplete="email"
          label={t("email")}
          required
          value={fields.email}
          onChange={(e) => set("email")(e.target.value)}
          error={errors.email}
        />
        <Input
          name="company"
          autoComplete="organization"
          label={t("company")}
          required
          value={fields.company}
          onChange={(e) => set("company")(e.target.value)}
          error={errors.company}
        />
        <Input
          name="phone"
          type="tel"
          autoComplete="tel"
          label={t("phone")}
          required
          value={fields.phone}
          onChange={(e) => set("phone")(e.target.value)}
          error={errors.phone}
        />
      </div>
      <fieldset name="industries" className="mt-4 border-0 p-0">
        <legend className="text-sm font-bold">{t("industry")} * <span className="font-normal text-[var(--ink-muted)]">({t("multiHint")})</span></legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {INDUSTRIES.map((code) => (
            <button key={code} type="button" aria-pressed={industries.includes(code)} onClick={() => toggleIndustry(code)}
              className={`min-h-11 rounded-full border px-4 text-sm font-bold ${industries.includes(code) ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--border)]"}`}>
              {t(`industries.${code}`)}
            </button>
          ))}
        </div>
        {errors.industries && <p className="mt-1 text-sm text-[var(--status-error)]">{errors.industries}</p>}
      </fieldset>
      <fieldset name="regions" className="mt-4 border-0 p-0">
        <legend className="text-sm font-bold">{t("region")} * <span className="font-normal text-[var(--ink-muted)]">({t("multiHint")})</span></legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {REGIONS.map((code) => (
            <button key={code} type="button" aria-pressed={regions.includes(code)} onClick={() => toggleRegion(code)}
              className={`min-h-11 rounded-full border px-4 text-sm font-bold ${regions.includes(code) ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--border)]"}`}>
              {t(`regions.${code}`)}
            </button>
          ))}
        </div>
        {errors.regions && <p className="mt-1 text-sm text-[var(--status-error)]">{errors.regions}</p>}
      </fieldset>
      <div className="mt-4 space-y-3">
        <Checkbox
          name="consent"
          label={t("consentContact")}
          checked={consentContact}
          onChange={(e) => setConsentContact(e.target.checked)}
          error={errors.consent}
        />
        <Checkbox
          name="consentMarketing"
          label={t("consentMarketing")}
          checked={consentMarketing}
          onChange={(e) => setConsentMarketing(e.target.checked)}
        />
      </div>
      <Button type="submit" className="mt-5 w-full rounded-full" disabled={busy}>
        {busy ? t("sending") : t("v2.submit")}
      </Button>
      <p className="mt-3 mb-0 text-xs text-[var(--ink-muted)]">{t("privacy")}</p>
    </form>
  );
}
