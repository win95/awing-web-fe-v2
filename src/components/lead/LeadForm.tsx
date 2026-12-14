"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { OtpInput } from "@/components/ui/OtpInput";
import { Select } from "@/components/ui/Select";
import { useUnlock } from "@/lib/unlock/UnlockContext";

type Step = "details" | "otp" | "unlocked";
type FieldErrors = Partial<Record<string, string>>;

const INDUSTRIES = ["retail", "fmcg", "fnb", "finance", "telecom", "agency", "other"] as const;
const REGIONS = ["nationwide", "north", "central", "south"] as const;
const REGION_LABELS: Record<(typeof REGIONS)[number], string> = {
  nationwide: "Toàn quốc",
  north: "Miền Bắc",
  central: "Miền Trung",
  south: "Miền Nam",
};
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

export function LeadForm({
  source = "network",
  onClose,
}: {
  source?: string;
  onClose?: () => void;
}) {
  const t = useTranslations("lead");
  const locale = useLocale();
  const { unlockTier } = useUnlock();
  const [step, setStep] = useState<Step>("details");
  const [fields, setFields] = useState({
    email: "",
    fullName: "",
    company: "",
    phone: "",
    industry: "",
    region: "",
  });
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

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) next.email = t("errors.email");
    if (!fields.fullName.trim()) next.fullName = t("errors.fullName");
    if (!fields.company.trim()) next.company = t("errors.company");
    if (!/^\+[1-9]\d{7,14}$/.test(normalizePhone(fields.phone))) next.phone = t("errors.phone");
    if (!fields.industry) next.industry = t("errors.industry");
    if (!fields.region) next.region = t("errors.region");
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
        industry: fields.industry,
        regions: [REGION_LABELS[fields.region as (typeof REGIONS)[number]]],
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
      if (typeof data.leadToken === "string") {
        localStorage.setItem(
          "awing_lead_token",
          JSON.stringify({ token: data.leadToken, expiresAt: Date.now() + 60 * 60 * 1000 })
        );
      }
      unlockTier("lead", {
        email: fields.email.trim(),
        fullName: fields.fullName.trim(),
        company: fields.company.trim(),
        phone: normalizePhone(fields.phone),
        industry: fields.industry,
        regions: [REGION_LABELS[fields.region as (typeof REGIONS)[number]]],
      });
      setStep("unlocked");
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

  if (step === "unlocked") {
    return (
      <div className="text-left">
        <CheckCircle2 className="h-10 w-10 text-[var(--status-success)]" aria-hidden="true" />
        <h3 className="aw-h3 mt-3 mb-0">{t("unlockedTitle")}</h3>
        <p className="mt-2 mb-0 text-sm text-[var(--ink-muted)]">
          {t("unlockedDescription", { name: fields.fullName.trim() })}
        </p>
        <ul className="mt-4 space-y-2 text-sm">
          {[t("benefit1"), t("benefit2"), t("benefit3")].map((benefit) => (
            <li key={benefit} className="flex gap-2">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-success)]"
                aria-hidden="true"
              />
              {benefit}
            </li>
          ))}
        </ul>
        <Button type="button" className="mt-6 w-full" onClick={onClose}>
          {t("backToData")}
        </Button>
      </div>
    );
  }

  if (step === "otp") {
    return (
      <form onSubmit={submitOtp} noValidate className="text-left">
        <h3 className="aw-h3 m-0">{t("otpTitle")}</h3>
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
        <Button type="submit" className="mt-5 w-full" disabled={busy}>
          {busy ? t("verifying") : t("verify")}
        </Button>
        <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm font-bold">
          <button
            type="button"
            onClick={resend}
            disabled={busy || cooldown > 0}
            className="text-[var(--link)] disabled:cursor-not-allowed disabled:text-[var(--ink-muted)]"
          >
            {cooldown > 0 ? t("resendIn", { seconds: cooldown }) : t("resend")}
          </button>
          <button
            type="button"
            onClick={() => setStep("details")}
            className="text-[var(--ink-muted)] hover:underline"
          >
            {t("differentEmail")}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form ref={formRef} onSubmit={submitDetails} noValidate className="text-left">
      <Badge tone="accent">{t("badge")}</Badge>
      <h3 className="aw-h3 mt-3 mb-0">{t("title")}</h3>
      <p className="mt-2 mb-0 text-sm text-[var(--ink-muted)]">{t("description")}</p>
      {formError && (
        <Alert tone="error" className="mt-4">
          {formError}
        </Alert>
      )}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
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
          name="fullName"
          autoComplete="name"
          label={t("fullName")}
          required
          value={fields.fullName}
          onChange={(e) => set("fullName")(e.target.value)}
          error={errors.fullName}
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
        <Select
          name="industry"
          label={t("industry")}
          required
          value={fields.industry}
          onChange={(e) => set("industry")(e.target.value)}
          error={errors.industry}
          options={[
            { value: "", label: t("selectIndustry") },
            ...INDUSTRIES.map((key) => ({ value: key, label: t(`industries.${key}`) })),
          ]}
        />
        <Select
          name="region"
          label={t("region")}
          required
          value={fields.region}
          onChange={(e) => set("region")(e.target.value)}
          error={errors.region}
          options={[
            { value: "", label: t("selectRegion") },
            ...REGIONS.map((key) => ({ value: key, label: t(`regions.${key}`) })),
          ]}
        />
      </div>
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
      <Button type="submit" className="mt-5 w-full" disabled={busy}>
        {busy ? t("sending") : t("submit")}
      </Button>
      <p className="mt-3 mb-0 text-xs text-[var(--ink-muted)]">{t("privacy")}</p>
    </form>
  );
}
