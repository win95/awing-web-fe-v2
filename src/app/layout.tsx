import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AWING — Real Places. Real People. Real Impact.",
    template: "%s | AWING",
  },
  description:
    "Nền tảng Location-Based Marketing & Retail Media hàng đầu Việt Nam và Đông Nam Á — kết nối thương hiệu với người tiêu dùng thực tại hơn 12.000 điểm kết nối Wi-Fi.",
  icons: {
    icon: [{ url: "/assets/brand/app-icon-32.png", sizes: "32x32", type: "image/png" }],
    apple: [{ url: "/assets/brand/app-icon-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="vi"
      className={`${plusJakarta.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="aw-page flex min-h-full flex-col bg-[var(--surface)] font-sans text-[var(--ink)]">
        {children}
      </body>
    </html>
  );
}
