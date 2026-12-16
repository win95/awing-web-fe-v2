"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { PlatformIcon } from "@/components/brand/PlatformIcon";
import { SearchModal } from "@/components/common/SearchModal";
import { LoginPopup } from "@/components/common/LoginPopup";
import { buttonVariants } from "@/components/ui/Button";
import {
  ChevronDown,
  Search,
  User,
  ExternalLink,
  Menu,
  X,
  ArrowRight,
  Bookmark,
  FileText,
  LogIn,
} from "lucide-react";
import { CORE_MARKETER_PRODUCTS } from "@/lib/tokens";
import type { Locale, Market } from "@/lib/i18n/config";
import { useLocalizedPath } from "@/lib/i18n/LocaleRoutesContext";
import { cn } from "@/lib/utils";

type NavKey = "home" | "products" | "network" | "resources" | "about" | "newsroom";

interface MegaLinkItem {
  label: string;
  href: string;
  desc?: string;
}

const PRODUCT_SOLUTIONS: Record<string, { label: string; anchor: string }[]> = {
  location: [
    { label: "Venue Targeting", anchor: "venue-targeting" },
    { label: "Contextual Moments", anchor: "contextual-moments" },
    { label: "Interactive Ad Experiences", anchor: "interactive-ad-experiences" },
    { label: "Premium Venues", anchor: "premium-venues" },
  ],
  retail: [
    { label: "In-store Media", anchor: "in-store-media" },
    { label: "Product Trials & Sampling", anchor: "product-trials-sampling" },
    { label: "Voucher & Promotion", anchor: "voucher-promotion" },
    { label: "Commerce Integration", anchor: "commerce-integration" },
  ],
  measurement: [
    { label: "Measured Visits", anchor: "measured-visits" },
    { label: "Brand Lift Studies", anchor: "brand-lift-studies" },
    { label: "Conversion & Redemption", anchor: "conversion-redemption" },
    { label: "Sales Impact Analysis", anchor: "sales-impact-analysis" },
  ],
  insight: [
    { label: "Consumer Research", anchor: "consumer-research" },
    { label: "Location Intelligence", anchor: "location-intelligence" },
    { label: "Audience & Behavior", anchor: "audience-behavior" },
    { label: "Market Opportunity", anchor: "market-opportunity" },
  ],
};

function getActiveGroup(pathname: string, locale: Locale): NavKey | null {
  const stripped = pathname.replace(new RegExp(`^/${locale}`), "") || "/";
  if (stripped === "/") return "home";
  if (stripped.startsWith("/products") || stripped.startsWith("/solutions")) return "products";
  if (stripped.startsWith("/network") || stripped.startsWith("/data")) return "network";
  if (stripped.startsWith("/resources")) return "resources";
  if (
    stripped.startsWith("/about") ||
    stripped.startsWith("/partners") ||
    stripped.startsWith("/leadership") ||
    stripped.startsWith("/careers") ||
    stripped.startsWith("/contact")
  ) {
    return "about";
  }
  if (stripped.startsWith("/newsroom") || stripped.startsWith("/news")) return "newsroom";
  return null;
}

export function Header({ locale = "vi", market = "VN", authTier = "guest", authEmail = null, tempLoginEnabled = false }: { locale?: Locale; market?: Market; authTier?: "guest" | "account"; authEmail?: string | null; tempLoginEnabled?: boolean }) {
  const pathname = usePathname() || `/${locale}`;
  const router = useRouter();
  const getLocalizedPath = useLocalizedPath();
  const headerRef = useRef<HTMLElement>(null);

  const [openMega, setOpenMega] = useState<NavKey | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [platformOpen, setPlatformOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState<string | null>("products");
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [mobileSearchQuery, setMobileSearchQuery] = useState("");

  const isVi = locale === "vi";
  // TEMP logout clears server session cookie then refreshes tier rendering.
  async function logout() {
    await fetch("/api/auth/temp-login", { method: "DELETE" }).catch(() => null);
    closeAllMenus(); router.refresh();
  }
  const activeGroup = getActiveGroup(pathname, locale);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpenMega(null);
        setAccountOpen(false);
        setPlatformOpen(false);
        setMobileDrawerOpen(false);
        setSearchModalOpen(false);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMega(null);
        setAccountOpen(false);
        setPlatformOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const switchLocale = (nextLocale: Locale) => {
    setOpenMega(null);
    setMobileDrawerOpen(false);
    router.push(getLocalizedPath(nextLocale, pathname));
  };

  const closeAllMenus = () => {
    setOpenMega(null);
    setAccountOpen(false);
    setPlatformOpen(false);
    setMobileDrawerOpen(false);
  };

  const megaLinkGroups: Record<
    "network" | "resources" | "about" | "newsroom",
    {
      overviewTitle: string;
      overviewDesc: string;
      overviewHref: string;
      links: MegaLinkItem[];
    }
  > = {
    network: {
      overviewTitle: isVi ? "Mạng lưới AWING" : "AWING Network Overview",
      overviewDesc: isVi
        ? "Hơn 12.000+ điểm kết nối tại 34/34 tỉnh thành. Dữ liệu cập nhật hàng ngày."
        : "12,000+ verified venues across all 34 provinces. Updated daily before 07:00.",
      overviewHref: `/${locale}/network`,
      links: [
        {
          label: isVi ? "Tổng quan mạng lưới" : "Overview",
          href: `/${locale}/network`,
          desc: isVi
            ? "Bức tranh độ phủ & bản đồ 34 tỉnh thành"
            : "Network snapshot, updated daily",
        },
        {
          label: "Network Explorer",
          href: `/${locale}/network/explorer`,
          desc: isVi
            ? "Khám phá theo khu vực, thời gian & nhóm địa điểm"
            : "Pick metrics, dimensions and charts",
        },
        {
          label: "AWING Network Infrastructure",
          href: `/${locale}/network#infrastructure`,
          desc: isVi
            ? "Hạ tầng Wi-Fi hợp tác & nguồn cung truyền thông"
            : "Locations, venues, connectivity, partner network",
        },
      ],
    },
    resources: {
      overviewTitle: isVi ? "Thư viện Tài nguyên" : "All Resources",
      overviewDesc: isVi
        ? "Báo cáo nghiên cứu người tiêu dùng, white papers & case studies thực chiến."
        : "Consumer research reports, methodology papers, and verified campaign case studies.",
      overviewHref: `/${locale}/resources`,
      links: [
        {
          label: isVi ? "Báo cáo thị trường (Reports)" : "Reports",
          href: `/${locale}/resources?type=report`,
          desc: isVi ? "Khảo sát NielsenIQ & hành vi tại điểm bán" : "Market and consumer reports",
        },
        {
          label: isVi ? "Tài liệu chuyên sâu (Papers)" : "Papers",
          href: `/${locale}/resources?type=paper`,
          desc: isVi ? "Phương pháp đo lường & white papers" : "Methodology and white papers",
        },
        {
          label: "Case studies",
          href: `/${locale}/resources?type=case-study`,
          desc: isVi ? "Kết quả chiến dịch theo từng giải pháp" : "Campaign results by product",
        },
      ],
    },
    about: {
      overviewTitle: isVi ? "Về AWING" : "About AWING",
      overviewDesc: isVi
        ? "Từ hạ tầng Wi-Fi công cộng đến mạng lưới Location-Based Media hàng đầu khu vực."
        : "Connecting brands and consumers across real-world moments in Vietnam, Indonesia, Malaysia, and Japan.",
      overviewHref: `/${locale}/about`,
      links: [
        { label: isVi ? "Giới thiệu AWING" : "About AWING", href: `/${locale}/about` },
        { label: isVi ? "Đối tác hạ tầng" : "Partners", href: `/${locale}/partners?tab=partners` },
        {
          label: isVi ? "Khách hàng tiêu biểu" : "Clients",
          href: `/${locale}/partners?tab=clients`,
        },
        { label: "AWING People · Jobs", href: `/${locale}/careers` },
        {
          label: isVi ? "Ban lãnh đạo & Văn hóa" : "Leadership & Culture",
          href: `/${locale}/leadership`,
        },
        { label: isVi ? "Liên hệ" : "Contact", href: `/${locale}/contact` },
      ],
    },
    newsroom: {
      overviewTitle: "Newsroom",
      overviewDesc: isVi
        ? "Tin tức doanh nghiệp, cột mốc mở rộng quốc tế và các sự kiện sắp diễn ra."
        : "The latest milestones from AWING and where to meet our team next.",
      overviewHref: `/${locale}/newsroom`,
      links: [
        {
          label: isVi ? "Tổng quan Newsroom" : "Overview",
          href: `/${locale}/newsroom`,
          desc: isVi ? "Tin nổi bật & sự kiện mới nhất" : "Highlights across news and events",
        },
        {
          label: isVi ? "Tin tức (News)" : "News",
          href: `/${locale}/newsroom#news`,
          desc: isVi ? "Thông cáo báo chí, mở rộng & giải thưởng" : "Company, expansion, awards",
        },
        {
          label: isVi ? "Sự kiện (Events)" : "Events",
          href: `/${locale}/newsroom/events`,
          desc: isVi
            ? "Hội thảo, webinar tại Việt Nam & Indonesia"
            : "Conferences, webinars & workshops",
        },
      ],
    },
  };

  const navItems: { id: NavKey; label: string; href: string; hasMega?: boolean }[] = [
    { id: "home", label: isVi ? "Trang chủ" : "Home", href: `/${locale}` },
    {
      id: "products",
      label: isVi ? "Sản phẩm & Giải pháp" : "Products & Solutions",
      href: `/${locale}/products`,
      hasMega: true,
    },
    { id: "network", label: "Network", href: `/${locale}/network`, hasMega: true },
    {
      id: "resources",
      label: isVi ? "Tài nguyên" : "Resources",
      href: `/${locale}/resources`,
      hasMega: true,
    },
    { id: "about", label: isVi ? "Về AWING" : "Who is", href: `/${locale}/about`, hasMega: true },
    { id: "newsroom", label: "Newsroom", href: `/${locale}/newsroom`, hasMega: true },
  ];

  const handleMobileSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMobileDrawerOpen(false);
    router.push(`/${locale}/search?q=${encodeURIComponent(mobileSearchQuery.trim())}`);
  };

  return (
    <>
      <header
        ref={headerRef}
        className="sticky top-0 z-40 border-b border-[var(--header-border)] bg-[var(--header-bg)] text-[var(--ink)]"
      >
        {/* Main Header Bar */}
        <div className="aw-container flex h-[56px] items-center gap-3 xl:h-[72px]">
          {/* Wordmark Logo */}
          <Link
            href={`/${locale}`}
            onClick={closeAllMenus}
            className="inline-flex shrink-0 items-center rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)]"
            aria-label="AWING Home"
          >
            <span className="hidden xl:inline-flex">
              <Logo variant="wordmark" width={112} priority />
            </span>
            <span className="inline-flex xl:hidden">
              <Logo variant="wordmark" width={96} priority />
            </span>
          </Link>

          {/* 6 Top-Level Desktop Nav Groups (>=1200px) */}
          <nav aria-label="Main navigation" className="hidden min-w-0 flex-1 xl:block">
            <ul className="m-0 flex list-none items-center gap-1 p-0">
              {navItems.map((item) => {
                const isActive = activeGroup === item.id;
                const isOpen = openMega === item.id;

                if (!item.hasMega) {
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={closeAllMenus}
                        className={cn(
                          "relative inline-flex h-[44px] items-center rounded-[var(--radius-sm)] px-2 text-[14px] font-semibold whitespace-nowrap min-[1600px]:px-2.5 min-[1600px]:text-[15px] text-[var(--ink)] no-underline transition-colors hover:bg-[var(--surface-subtle)]",
                          isActive &&
                            "after:absolute after:right-2.5 after:bottom-[-14px] after:left-2.5 after:h-[3px] after:rounded-t after:bg-[var(--accent)]"
                        )}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                }

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => {
                        setAccountOpen(false);
                        setPlatformOpen(false);
                        setOpenMega((prev) => (prev === item.id ? null : item.id));
                      }}
                      className={cn(
                        "relative inline-flex h-[44px] cursor-pointer items-center gap-1 rounded-[var(--radius-sm)] px-2 text-[14px] font-semibold whitespace-nowrap min-[1600px]:px-2.5 min-[1600px]:text-[15px] text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]",
                        (isActive || isOpen) &&
                          "after:absolute after:right-2.5 after:bottom-[-14px] after:left-2.5 after:h-[3px] after:rounded-t after:bg-[var(--accent)]"
                      )}
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          "h-4 w-4 text-[var(--ink-muted)] transition-transform duration-150",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Right Tools */}
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            {/* Search Overlay Trigger */}
            <button
              type="button"
              onClick={() => {
                closeAllMenus();
                setSearchModalOpen(true);
              }}
              aria-label={isVi ? "Tìm kiếm (Ctrl+K)" : "Search (Ctrl+K)"}
              className="hidden h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] xl:inline-flex"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* Language Switcher EN | VI */}
            <div
              role="group"
              aria-label={isVi ? "Ngôn ngữ" : "Language"}
              className="hidden rounded-full bg-[var(--surface-subtle)] p-0.5 ring-1 ring-[var(--border)] ring-inset xl:inline-flex"
            >
              {(["en", "vi"] as const).map((code) => {
                const selected = locale === code;
                return (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => switchLocale(code)}
                    className={cn(
                      "min-h-[32px] min-w-[34px] cursor-pointer rounded-full px-2 text-xs font-bold uppercase transition-colors",
                      selected
                        ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm ring-1 ring-[var(--border-strong)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    )}
                  >
                    {code.toUpperCase()}
                  </button>
                );
              })}
            </div>

            {/* Your Account Dropdown */}
            <div className="relative hidden xl:block">
              <button
                type="button"
                aria-expanded={accountOpen}
                onClick={() => {
                  setOpenMega(null);
                  setPlatformOpen(false);
                  setAccountOpen((prev) => !prev);
                }}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                <span className="hidden max-w-40 truncate min-[1600px]:inline">{authTier === "account" && authEmail ? authEmail : isVi ? "Tài khoản" : "Your Account"}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "h-3.5 w-3.5 text-[var(--ink-muted)] transition-transform duration-150",
                    accountOpen && "rotate-180"
                  )}
                />
              </button>

              {accountOpen && (
                <div className="absolute top-[calc(100%+8px)] right-0 z-50 w-64 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] p-2 shadow-xl">
                  <Link
                    href={`/${locale}/account`}
                    onClick={closeAllMenus}
                    className="flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm font-semibold text-[var(--ink)] no-underline hover:bg-[var(--surface-subtle)]"
                  >
                    <Bookmark className="h-4 w-4 text-[var(--ink-muted)]" />
                    <div>
                      <div>{isVi ? "Chế độ xem đã lưu" : "Saved views"}</div>
                      <div className="text-xs font-normal text-[var(--ink-muted)]">
                        {isVi ? "Bộ lọc Network Explorer" : "Your Explorer & heatmap cuts"}
                      </div>
                    </div>
                  </Link>
                  <Link
                    href={`/${locale}/account?tab=documents`}
                    onClick={closeAllMenus}
                    className="flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm font-semibold text-[var(--ink)] no-underline hover:bg-[var(--surface-subtle)]"
                  >
                    <FileText className="h-4 w-4 text-[var(--ink-muted)]" />
                    <div>
                      <div>{isVi ? "Tài liệu & File dữ liệu" : "Documents & downloads"}</div>
                      <div className="text-xs font-normal text-[var(--ink-muted)]">
                        {isVi ? "Lịch sử đọc & tải báo cáo" : "Reports & CSV exports"}
                      </div>
                    </div>
                  </Link>
                  <div className="my-1 border-t border-[var(--border)]" />
                  {authTier === "account" ? (
                    <button type="button" onClick={logout} className="flex w-full cursor-pointer items-center gap-3 rounded-[var(--radius-sm)] border-0 bg-transparent px-3 py-2.5 text-left text-sm font-bold text-[var(--accent)] hover:bg-[var(--accent-subtle)]">
                      <LogIn className="h-4 w-4" />
                      <span>{isVi ? "Đăng xuất" : "Log out"}{authEmail ? ` (${authEmail})` : ""}</span>
                    </button>
                  ) : (
                  <button
                    type="button"
                    onClick={() => { closeAllMenus(); setLoginOpen(true); }}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-[var(--radius-sm)] border-0 bg-transparent px-3 py-2.5 text-left text-sm font-bold text-[var(--accent)] hover:bg-[var(--accent-subtle)]"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>{isVi ? "Đăng nhập / Tạo tài khoản" : "Log in / Create account"}</span>
                  </button>
                  )}
                </div>
              )}
            </div>

            {/* AWING Platform Pill Dropdown */}
            <div className="relative hidden xl:block">
              <button
                type="button"
                aria-expanded={platformOpen}
                onClick={() => {
                  setOpenMega(null);
                  setAccountOpen(false);
                  setPlatformOpen((prev) => !prev);
                }}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border-2 border-[var(--border-strong)] px-3 text-sm font-bold whitespace-nowrap text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
              >
                <span>AWING Platform</span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "h-3.5 w-3.5 text-[var(--ink-muted)] transition-transform duration-150",
                    platformOpen && "rotate-180"
                  )}
                />
              </button>

              {platformOpen && (
                <div className="absolute top-[calc(100%+8px)] right-0 z-50 w-80 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] p-2 shadow-xl">
                  <Link
                    href={`/${locale}/products/ads-manager`}
                    onClick={closeAllMenus}
                    className="flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-[var(--ink)] no-underline hover:bg-[var(--surface-subtle)]"
                  >
                    <PlatformIcon platform="ads" size={32} showCaption={false} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1 text-sm font-bold">
                        <span>Ads Manager</span>
                        <ExternalLink className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {isVi
                          ? "Quản trị & tối ưu chiến dịch tự động"
                          : "Plan, manage and optimize campaigns"}
                      </div>
                    </div>
                  </Link>
                  <Link
                    href={`/${locale}/products/awing-network`}
                    onClick={closeAllMenus}
                    className="flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-[var(--ink)] no-underline hover:bg-[var(--surface-subtle)]"
                  >
                    <PlatformIcon platform="network" size={32} showCaption={false} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1 text-sm font-bold">
                        <span>AWING Network</span>
                        <ExternalLink className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {isVi
                          ? "Cổng đối tác điểm bán & hạ tầng Wi-Fi"
                          : "Partner portal: locations, venues, supply"}
                      </div>
                    </div>
                  </Link>
                  <div className="mt-1 border-t border-[var(--border)] px-3 py-2 text-xs text-[var(--ink-muted)]">
                    <Link
                      href={`/${locale}/auth`}
                      onClick={closeAllMenus}
                      className="font-bold text-[var(--link)] no-underline hover:underline"
                    >
                      AAP &amp; ACM Tools ↗
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Search Icon + Burger (<1200px) */}
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              aria-label={isVi ? "Tìm kiếm" : "Search"}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[var(--ink)] hover:bg-[var(--surface-subtle)] xl:hidden"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen((prev) => !prev)}
              aria-expanded={mobileDrawerOpen}
              aria-label={mobileDrawerOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[var(--ink)] hover:bg-[var(--surface-subtle)] xl:hidden"
            >
              {mobileDrawerOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Desktop Mega-Menu Panel (>=1200px) */}
        {openMega && (
          <div className="absolute inset-x-0 top-full z-40 hidden border-t border-b border-[var(--header-border)] bg-[var(--header-bg)] shadow-lg xl:block">
            <div className="aw-container py-8 pb-10">
              {openMega === "products" ? (
                <div>
                  <div className="grid grid-cols-4 gap-6">
                    {CORE_MARKETER_PRODUCTS.map((prod) => {
                      const prodSlug = isVi ? prod.slugVi : prod.slug;
                      const prodTitle = isVi ? prod.nameVi : prod.name;
                      const prodTagline = isVi ? prod.taglineVi : prod.tagline;
                      const sols = PRODUCT_SOLUTIONS[prod.id] || [];

                      return (
                        <div
                          key={prod.id}
                          data-product={prod.id}
                          className="flex flex-col gap-1 border-t-[3px] border-[var(--product)] pt-4"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-extrabold text-[var(--product-text)]">
                              {prod.number}
                            </span>
                            <PlatformIcon
                              platform={prod.platformIcon}
                              size={28}
                              showCaption={false}
                            />
                          </div>
                          <Link
                            href={`/${locale}/products/${prodSlug}`}
                            onClick={closeAllMenus}
                            className="mt-1 text-base font-bold text-[var(--ink)] no-underline hover:underline"
                          >
                            {prodTitle}
                          </Link>
                          <p className="m-0 text-[13px] leading-[18px] text-[var(--ink-muted)]">
                            {prodTagline}
                          </p>
                          <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0 text-sm">
                            {sols.map((sol) => (
                              <li key={sol.anchor}>
                                <Link
                                  href={`/${locale}/products/${prodSlug}#${sol.anchor}`}
                                  onClick={closeAllMenus}
                                  className="text-[var(--ink)] no-underline hover:text-[var(--link)] hover:underline"
                                >
                                  {sol.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-5">
                    <Link
                      href={`/${locale}/products`}
                      onClick={closeAllMenus}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--link)] no-underline hover:underline"
                    >
                      <span>
                        {isVi ? "Xem tất cả 4 sản phẩm & giải pháp" : "All 4 products & solutions"}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <p className="m-0 text-xs text-[var(--ink-muted)]">
                      {isVi
                        ? "Khách hàng & Đối tác hạ tầng truy cập Ads Manager và AWING Network tại mục AWING Platform."
                        : "Campaign platform & Venue portal (Ads Manager · AWING Network) live under AWING Platform."}
                    </p>
                  </div>
                </div>
              ) : openMega !== "home" ? (
                <div className="grid grid-cols-12 items-start gap-8">
                  <Link
                    href={megaLinkGroups[openMega].overviewHref}
                    onClick={closeAllMenus}
                    className="col-span-4 flex flex-col gap-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] p-6 text-[var(--ink)] no-underline transition-colors hover:bg-[var(--accent-subtle)]"
                  >
                    <span className="text-xl font-extrabold">
                      {megaLinkGroups[openMega].overviewTitle}
                    </span>
                    <span className="text-sm leading-5 text-[var(--ink-muted)]">
                      {megaLinkGroups[openMega].overviewDesc}
                    </span>
                    <span className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-[var(--link)]">
                      <span>{isVi ? "Khám phá ngay" : "Explore overview"}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </Link>

                  <div className="col-span-8">
                    <span className="mb-3 block text-xs font-bold tracking-wider text-[var(--ink-muted)] uppercase">
                      {isVi ? "Truy cập nhanh" : "In this section"}
                    </span>
                    <ul className="m-0 grid list-none grid-cols-2 gap-x-8 gap-y-3 p-0">
                      {megaLinkGroups[openMega].links.map((item) => (
                        <li key={item.href + item.label}>
                          <Link
                            href={item.href}
                            onClick={closeAllMenus}
                            className="flex flex-col gap-0.5 py-1.5 text-[var(--ink)] no-underline hover:text-[var(--link)] hover:underline"
                          >
                            <span className="text-[15px] font-semibold">{item.label}</span>
                            {item.desc && (
                              <span className="text-[13px] font-normal text-[var(--ink-muted)]">
                                {item.desc}
                              </span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* Mobile Drawer (<1200px, matching M-Menu.dc.html) */}
        {mobileDrawerOpen && (
          <div className="flex max-h-[calc(100vh-56px)] flex-col overflow-y-auto border-t border-[var(--border)] bg-[var(--surface)] xl:hidden">
            {/* Top Mobile Search + Account + Language + Platform Tools */}
            <div className="flex flex-col gap-3 border-b border-[var(--border)] bg-[var(--surface-subtle)] p-4">
              <form
                onSubmit={handleMobileSearchSubmit}
                className="flex h-12 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5"
              >
                <Search className="h-5 w-5 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                <input
                  type="search"
                  value={mobileSearchQuery}
                  onChange={(e) => setMobileSearchQuery(e.target.value)}
                  placeholder={
                    isVi ? "Tìm sản phẩm, dữ liệu, báo cáo..." : "Search products, data, reports"
                  }
                  className="min-w-0 flex-1 border-0 bg-transparent text-base text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)]"
                />
              </form>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { if (authTier === "account") { void logout(); } else { closeAllMenus(); setLoginOpen(true); } }}
                  className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-semibold text-[var(--ink)]"
                >
                  <User className="h-4 w-4" />
                  <span>{authTier === "account" ? (isVi ? "Đăng xuất" : "Log out") : isVi ? "Đăng nhập" : "Log in"}</span>
                </button>
                <Link
                  href={`/${locale}/auth?mode=create`}
                  onClick={closeAllMenus}
                  className="flex h-12 items-center justify-center rounded-full bg-[var(--ink)] px-3 text-sm font-semibold text-[var(--surface)] no-underline"
                >
                  {isVi ? "Tạo tài khoản" : "Create account"}
                </Link>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex h-11 rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5">
                  {(["en", "vi"] as const).map((code) => {
                    const selected = locale === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => switchLocale(code)}
                        className={cn(
                          "cursor-pointer rounded-full px-3.5 text-xs font-bold uppercase",
                          selected
                            ? "bg-[var(--ink)] text-[var(--surface)]"
                            : "text-[var(--ink-muted)]"
                        )}
                      >
                        {code.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
                <Link
                  href={`/${locale}/products/ads-manager`}
                  onClick={closeAllMenus}
                  className={buttonVariants({
                    variant: "secondary",
                    className: "flex-1 justify-center text-sm",
                  })}
                >
                  <span>AWING Platform</span>
                  <ExternalLink className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* 6 Mobile Navigation Groups */}
            <nav aria-label="Mobile menu" className="px-4 pb-8">
              <Link
                href={`/${locale}`}
                onClick={closeAllMenus}
                className="flex min-h-[56px] items-center border-b border-[var(--border)] text-lg font-bold text-[var(--ink)] no-underline"
              >
                {isVi ? "Trang chủ" : "Home"}
              </Link>

              {[
                {
                  key: "products",
                  label: isVi ? "Sản phẩm & Giải pháp" : "Products & Solutions",
                  overviewLabel: isVi ? "Tất cả 4 sản phẩm" : "All 4 products",
                  overviewHref: `/${locale}/products`,
                  items: CORE_MARKETER_PRODUCTS.map((p) => ({
                    label: `${p.number} ${isVi ? p.nameVi : p.name}`,
                    href: `/${locale}/products/${isVi ? p.slugVi : p.slug}`,
                    dotColor: p.primary,
                  })),
                },
                ...(["network", "resources", "about", "newsroom"] as const).map((key) => ({
                  key,
                  label: navItems.find((n) => n.id === key)?.label || key,
                  overviewLabel: megaLinkGroups[key].overviewTitle,
                  overviewHref: megaLinkGroups[key].overviewHref,
                  items: megaLinkGroups[key].links.map((l) => ({
                    label: l.label,
                    href: l.href,
                    dotColor: "#adadad",
                  })),
                })),
              ].map((group) => {
                const isExpanded = mobileAccordion === group.key;
                return (
                  <div key={group.key} className="border-b border-[var(--border)]">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setMobileAccordion(isExpanded ? null : group.key)}
                      className="flex min-h-[56px] w-full cursor-pointer items-center justify-between text-left text-lg font-bold text-[var(--ink)]"
                    >
                      <span>{group.label}</span>
                      <ChevronDown
                        className={cn(
                          "h-5 w-5 text-[var(--ink-muted)] transition-transform duration-150",
                          isExpanded && "rotate-180"
                        )}
                      />
                    </button>
                    {isExpanded && (
                      <ul className="m-0 flex list-none flex-col pb-3 pl-0">
                        <li>
                          <Link
                            href={group.overviewHref}
                            onClick={closeAllMenus}
                            className="flex min-h-[44px] items-center text-[15px] font-bold text-[var(--accent)] no-underline"
                          >
                            {group.overviewLabel}
                          </Link>
                        </li>
                        {group.items.map((item) => (
                          <li key={item.href + item.label}>
                            <Link
                              href={item.href}
                              onClick={closeAllMenus}
                              className="flex min-h-[44px] items-center gap-2.5 text-[15px] font-medium text-[var(--ink)] no-underline"
                            >
                              <span
                                aria-hidden="true"
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: item.dotColor }}
                              />
                              <span>{item.label}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}

              <div className="pt-5">
                <Link
                  href={`/${locale}/contact`}
                  onClick={closeAllMenus}
                  className={buttonVariants({ variant: "primary", className: "w-full" })}
                >
                  {isVi ? "Liên hệ tư vấn giải pháp" : "Talk to a specialist"}
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <LoginPopup locale={locale} open={loginOpen} onClose={() => setLoginOpen(false)} tempEnabled={tempLoginEnabled} />
      <SearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        locale={locale}
        market={market}
      />
    </>
  );
}
