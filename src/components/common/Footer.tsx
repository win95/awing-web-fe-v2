"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { ContactLine } from "@/components/brand/ContactLine";
import { Accordion } from "@/components/ui/Accordion";
import { buttonVariants } from "@/components/ui/Button";
import { Globe, ArrowRight, CheckCircle2 } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { useLocalizedPath } from "@/lib/i18n/LocaleRoutesContext";

export function Footer({ locale = "vi" }: { locale?: Locale }) {
  const pathname = usePathname() || `/${locale}`;
  const router = useRouter();
  const getLocalizedPath = useLocalizedPath();
  const isVi = locale === "vi";

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const columns = [
    {
      title: isVi ? "Sản phẩm & Giải pháp" : "Products & Solutions",
      links: [
        {
          label: "Location-Based Channel",
          href: `/${locale}/products/${isVi ? "quang-cao-theo-dia-diem" : "location-based-channel"}`,
        },
        {
          label: "Retail Media & Activation",
          href: `/${locale}/products/${isVi ? "retail-media-va-kich-hoat-ban-le" : "retail-media-and-activation"}`,
        },
        {
          label: "Measurement",
          href: `/${locale}/products/${isVi ? "do-luong-hieu-qua" : "measurement"}`,
        },
        {
          label: "Insights",
          href: `/${locale}/products/${isVi ? "phan-tich-thi-truong" : "insights"}`,
        },
      ],
    },
    {
      title: "Network",
      links: [
        { label: isVi ? "Tổng quan mạng lưới" : "Overview", href: `/${locale}/network` },
        { label: "Network Explorer", href: `/${locale}/network/explorer` },
        { label: "AWING Network", href: `/${locale}/network#infrastructure` },
      ],
    },
    {
      title: isVi ? "Tài nguyên" : "Resources",
      links: [
        {
          label: isVi ? "Báo cáo thị trường" : "Reports",
          href: `/${locale}/resources?type=report`,
        },
        { label: isVi ? "Tài liệu chuyên sâu" : "Papers", href: `/${locale}/resources?type=paper` },
        { label: "Case studies", href: `/${locale}/resources?type=case-study` },
        { label: "UI Components Doc", href: `/${locale}/components-doc` },
      ],
    },
    {
      title: isVi ? "Về AWING" : "Who is",
      links: [
        { label: isVi ? "Giới thiệu AWING" : "About AWING", href: `/${locale}/about` },
        { label: isVi ? "Đối tác" : "Partners", href: `/${locale}/partners?tab=partners` },
        { label: isVi ? "Khách hàng" : "Clients", href: `/${locale}/partners?tab=clients` },
        { label: "AWING People · Jobs", href: `/${locale}/careers` },
        {
          label: isVi ? "Lãnh đạo & Văn hóa" : "Leadership & Culture",
          href: `/${locale}/leadership`,
        },
        { label: isVi ? "Liên hệ" : "Contact", href: `/${locale}/contact` },
      ],
    },
    {
      title: "Newsroom",
      links: [
        { label: isVi ? "Tin tức" : "News", href: `/${locale}/newsroom` },
        { label: isVi ? "Sự kiện" : "Events", href: `/${locale}/newsroom/events` },
      ],
    },
    {
      title: isVi ? "Hỗ trợ & Nền tảng" : "Support & Platform",
      links: [
        { label: "FAQ (Wi-Fi & Products)", href: `/${locale}/faq` },
        { label: isVi ? "Tư vấn chuyên gia" : "Talk to a specialist", href: `/${locale}/contact` },
        { label: "Ads Manager", href: `/${locale}/products/ads-manager` },
        { label: "AWING Network Portal", href: `/${locale}/products/awing-network` },
        {
          label: isVi ? "Quyền riêng tư & Điều khoản" : "Privacy & Terms",
          href: `/${locale}/legal/privacy`,
        },
      ],
    },
  ];

  const offices = [
    {
      city: "Hà Nội",
      role: isVi ? "Trụ sở chính" : "Head office",
      addr: "Tầng 21, Tòa nhà VCCI, 9 Đào Duy Anh, P. Kim Liên, Hà Nội",
    },
    {
      city: "TP. Hồ Chí Minh",
      role: isVi ? "Văn phòng phía Nam" : "Southern office",
      addr: "Tầng 7, DC Tower, 111D Lý Chính Thắng, P. Xuân Hòa, TP. Hồ Chí Minh",
    },
    {
      city: "Jakarta",
      role: "PT AWING Indonesia",
      addr: "PT AWING Indonesia · Tầng 25, AIA Central Tower, Jl. Jenderal Sudirman Kav. 48A, Jakarta",
    },
  ];

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setErrorMsg(isVi ? "Vui lòng nhập email hợp lệ." : "Please enter a valid email address.");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), locale, source: "footer" }),
      });
      if (!res.ok) {
        throw new Error("Subscribe failed");
      }
      setSubscribed(true);
      setEmail("");
    } catch {
      setErrorMsg(
        isVi
          ? "Không thể đăng ký lúc này. Vui lòng thử lại sau."
          : "Unable to subscribe right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--footer-bg)] text-[var(--ink)]">
      <div className="aw-container py-14 pb-10">
        {/* Top Grid: Brand + 6 Columns */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-3">
            <Link href={`/${locale}`} aria-label="AWING Home" className="inline-flex w-fit">
              <Logo variant="wordmark" width={136} />
            </Link>
            <p className="m-0 max-w-[260px] text-sm leading-5 text-[var(--ink-muted)]">
              {isVi
                ? "Real Places. Real People. Real Impact. Nền tảng truyền thông theo địa điểm hàng đầu khu vực."
                : "Real Places. Real People. Real Impact. Location-Based Marketing & Retail Media platform."}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--ink)]">
                ISO/IEC 27001
              </span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--ink)]">
                34/34 {isVi ? "Tỉnh thành" : "Provinces"}
              </span>
            </div>
          </div>

          {/* Desktop 6 columns */}
          <div className="hidden grid-cols-3 gap-x-6 gap-y-8 lg:col-span-9 lg:grid">
            {columns.map((col) => (
              <div key={col.title}>
                <span className="mb-3 block text-sm font-bold text-[var(--ink)]">{col.title}</span>
                <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        className="text-[var(--ink-muted)] no-underline transition-colors hover:text-[var(--ink)] hover:underline"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Mobile / Tablet Accordions (<1024px) */}
          <div className="lg:hidden">
            <Accordion
              allowMultiple
              items={columns.map((col, idx) => ({
                id: `fcol-${idx}`,
                title: col.title,
                content: (
                  <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm">
                    {col.links.map((l) => (
                      <li key={l.label}>
                        <Link
                          href={l.href}
                          className="inline-flex min-h-[36px] items-center text-[var(--ink)] no-underline hover:underline"
                        >
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ),
              }))}
            />
          </div>
        </div>

        {/* Middle Contact, 3 Offices & Newsletter */}
        <div className="mt-10 grid grid-cols-1 gap-8 border-t border-[var(--border)] pt-8 lg:grid-cols-12">
          {/* 3 Offices */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-6">
            {offices.map((office) => (
              <div
                key={office.city}
                className="flex flex-col gap-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                <div className="text-sm font-bold text-[var(--ink)]">{office.city}</div>
                <div className="text-xs font-semibold text-[var(--accent)]">{office.role}</div>
                <div className="mt-1 text-xs leading-[18px] text-[var(--ink-muted)]">
                  {office.addr}
                </div>
              </div>
            ))}
          </div>

          {/* Direct Contact + Newsletter */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-6">
            <div className="flex flex-wrap gap-6">
              <ContactLine icon="email" label="Email">
                <a
                  href="mailto:business@awing.vn"
                  className="font-semibold text-[var(--ink)] no-underline hover:underline"
                >
                  business@awing.vn
                </a>
              </ContactLine>
              <ContactLine icon="phone" label="Hotline">
                <a
                  href="tel:0901050517"
                  className="aw-num font-semibold text-[var(--ink)] no-underline hover:underline"
                >
                  0901 050 517
                </a>
              </ContactLine>
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="mb-2 text-sm font-bold text-[var(--ink)]">
                {isVi
                  ? "Nhận bản tin nghiên cứu & cập nhật Network hàng tháng"
                  : "Monthly AWING Research & Network Updates"}
              </div>
              {subscribed ? (
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--status-success)]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {isVi
                      ? "Đăng ký nhận bản tin thành công!"
                      : "Thanks! You are subscribed to AWING updates."}
                  </span>
                </div>
              ) : (
                <form onSubmit={handleNewsletterSubmit} className="flex flex-col gap-2 sm:flex-row">
                  <label htmlFor="footer-newsletter-email" className="sr-only">
                    {isVi ? "Email công việc" : "Work email"}
                  </label>
                  <input
                    id="footer-newsletter-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="h-11 min-w-0 flex-1 rounded-full border border-[var(--border-strong)] bg-[var(--input-bg)] px-4 text-sm text-[var(--ink)] outline-none focus:border-[var(--focus-ring)]"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className={buttonVariants({
                      variant: "primary",
                      size: "sm",
                      className: "h-11 px-5",
                    })}
                  >
                    <span>{isVi ? "Đăng ký" : "Subscribe"}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </form>
              )}
              {errorMsg && (
                <p className="mt-1.5 mb-0 text-xs font-semibold text-[var(--status-error)]">
                  {errorMsg}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Social Chips & Bottom Copyright + Legal + Market Switcher */}
        <div className="mt-8 flex flex-col gap-6 border-t border-[var(--border)] pt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {[
                { label: "LinkedIn", href: "https://www.linkedin.com/company/awing-jsc" },
                { label: "Facebook", href: "https://www.facebook.com/awing.vn" },
                { label: "YouTube", href: "https://www.youtube.com/@awing" },
                { label: "Zalo OA", href: `/${locale}/contact` },
                { label: "TikTok", href: `/${locale}/newsroom` },
              ].map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target={social.href.startsWith("http") ? "_blank" : undefined}
                  rel={social.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="inline-flex min-h-[34px] items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--ink)] no-underline hover:border-[var(--ink)]"
                >
                  {social.label}
                </a>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
              <Globe className="h-4 w-4" aria-hidden="true" />
              <span>{isVi ? "Thị trường / Ngôn ngữ:" : "Market / Language:"}</span>
              <select
                aria-label={isVi ? "Chọn ngôn ngữ" : "Select language"}
                value={locale}
                onChange={(e) => router.push(getLocalizedPath(e.target.value as Locale, pathname))}
                className="h-8 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)]"
              >
                <option value="vi">Vietnam · Tiếng Việt (awing.vn)</option>
                <option value="en">Global · English (awing.global)</option>
                <option value="id">Indonesia · Bahasa (awing.id)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col-reverse items-start justify-between gap-4 text-[13px] text-[var(--ink-muted)] sm:flex-row sm:items-center">
            <p className="m-0">
              © 2026 AWING Joint Stock Company.{" "}
              {isVi ? "Đã đăng ký bản quyền." : "All rights reserved."}
            </p>
            <div className="flex flex-wrap gap-6">
              <Link
                href={`/${locale}/legal/privacy`}
                className="text-[var(--ink-muted)] no-underline hover:text-[var(--ink)] hover:underline"
              >
                {isVi ? "Chính sách bảo mật" : "Privacy Policy"}
              </Link>
              <Link
                href={`/${locale}/legal/terms`}
                className="text-[var(--ink-muted)] no-underline hover:text-[var(--ink)] hover:underline"
              >
                {isVi ? "Điều khoản sử dụng" : "Terms of Use"}
              </Link>
              <Link
                href={`/${locale}/legal/cookies`}
                className="text-[var(--ink-muted)] no-underline hover:text-[var(--ink)] hover:underline"
              >
                {isVi ? "Cài đặt Cookie" : "Cookie Settings"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
