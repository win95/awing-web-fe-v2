"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { MessageSquare, HelpCircle, PhoneCall, X, ArrowRight, CheckCircle2 } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type SupportMode = "closed" | "menu" | "chat";

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
}

export function SupportFab({ locale = "vi" }: { locale?: Locale }) {
  const isVi = locale === "vi";
  const [mode, setMode] = useState<SupportMode>("closed");
  const [draft, setDraft] = useState("");
  const [sentLead, setSentLead] = useState(false);

  useEffect(() => {
    if (mode === "closed") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMode("closed");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "m1",
      sender: "bot",
      text: isVi
        ? "Chào bạn! Bạn đang quan tâm đến chiến dịch quảng cáo, dữ liệu Network hay hợp tác hạ tầng điểm bán?"
        : "Hi! What are you planning: a campaign, Network data, or joining as a venue partner?",
    },
  ]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${messages.length + 1}`,
      sender: "user",
      text: trimmed,
    };

    const replyText = isVi
      ? "Cảm ơn bạn đã chia sẻ! Chuyên viên Retail Media của AWING sẽ phản hồi qua email hoặc bạn có thể gửi brief trực tiếp tại trang Liên hệ."
      : "Great. Our Retail Media specialist can prepare a tailored plan — leave your work email at Talk to a specialist and we’ll follow up within office hours.";

    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: `b-${prev.length + 2}`, sender: "bot", text: replyText },
    ]);
    setDraft("");
    setSentLead(true);
  };

  return (
    <div className="fixed right-4 bottom-[84px] z-40 flex flex-col items-end gap-3 lg:right-6 lg:bottom-6 print:hidden">
      {/* Mode 1: Quick Support Menu */}
      {mode === "menu" && (
        <div
          role="dialog"
          aria-label={isVi ? "Hỗ trợ AWING" : "AWING Support"}
          className="flex w-[320px] max-w-[calc(100vw-32px)] flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xl"
        >
          <div className="px-1 pb-2">
            <div className="text-[17px] leading-6 font-extrabold text-[var(--ink)]">
              {isVi ? "AWING có thể hỗ trợ gì?" : "How can we help?"}
            </div>
            <div className="text-[13px] leading-[18px] text-[var(--ink-muted)]">
              {isVi
                ? "Đội ngũ trực tuyến Thứ 2 – Thứ 6, 08:30–17:30."
                : "Our team is online Mon–Fri, 08:30–17:30."}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMode("chat")}
            className="flex min-h-[56px] w-full cursor-pointer items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-left text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
          >
            <MessageSquare className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="flex flex-col">
              <span className="text-[15px] font-bold">
                {isVi ? "Trò chuyện ngay" : "Chat with us"}
              </span>
              <span className="text-xs text-[var(--ink-muted)]">
                {isVi ? "Phản hồi nhanh trong vài phút" : "Usually replies in a few minutes"}
              </span>
            </span>
          </button>

          <Link
            href={`/${locale}/faq`}
            onClick={() => setMode("closed")}
            className="flex min-h-[56px] items-center gap-3 rounded-lg border border-[var(--border)] px-3 py-2 text-[var(--ink)] no-underline transition-colors hover:bg-[var(--surface-subtle)]"
          >
            <HelpCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="flex flex-col">
              <span className="text-[15px] font-bold">FAQ</span>
              <span className="text-xs text-[var(--ink-muted)]">
                {isVi
                  ? "Wi-Fi miễn phí, sản phẩm, dữ liệu & tài khoản"
                  : "Wi-Fi, products, data and accounts"}
              </span>
            </span>
          </Link>

          <Link
            href={`/${locale}/contact?source=support`}
            onClick={() => setMode("closed")}
            className="flex min-h-[56px] items-center gap-3 rounded-lg bg-[var(--accent)] px-3 py-2 text-white no-underline transition-colors hover:bg-[var(--accent-hover)]"
          >
            <PhoneCall className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="flex flex-col">
              <span className="text-[15px] font-bold">
                {isVi ? "Tư vấn 1-1 với chuyên gia" : "Talk to a specialist"}
              </span>
              <span className="text-xs text-[#fce6df]">
                {isVi
                  ? "Để lại thông tin, chúng tôi gọi lại ngay"
                  : "Leave your details, we call you back"}
              </span>
            </span>
          </Link>
        </div>
      )}

      {/* Mode 2: Chat Box */}
      {mode === "chat" && (
        <div
          role="dialog"
          aria-label={isVi ? "Nhắn tin với AWING" : "Chat with AWING"}
          className="flex h-[420px] w-[340px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        >
          <div className="flex items-center justify-between bg-[var(--ink)] px-4 py-3 text-[var(--surface)]">
            <div className="flex flex-col">
              <span className="text-[15px] font-bold">AWING team</span>
              <span className="text-xs opacity-75">
                {isVi ? "Trực tuyến · hỗ trợ giờ hành chính" : "Online · replies in a few minutes"}
              </span>
            </div>
            <button
              type="button"
              aria-label={isVi ? "Quay lại tùy chọn hỗ trợ" : "Back to support options"}
              onClick={() => setMode("menu")}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[var(--surface)] hover:bg-white/10"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto bg-[var(--surface-subtle)] p-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "max-w-[85%] rounded-xl px-3 py-2 text-sm leading-5",
                  m.sender === "bot"
                    ? "self-start rounded-bl-sm border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]"
                    : "self-end rounded-br-sm bg-[var(--ink)] text-[var(--surface)]"
                )}
              >
                {m.text}
              </div>
            ))}
            {sentLead && (
              <Link
                href={`/${locale}/contact?source=support`}
                onClick={() => setMode("closed")}
                className="mt-1 inline-flex items-center gap-1.5 self-start text-xs font-bold text-[var(--accent)] no-underline hover:underline"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{isVi ? "Gửi yêu cầu chi tiết →" : "Open full lead form →"}</span>
              </Link>
            )}
          </div>

          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-[var(--border)] bg-[var(--surface)] p-3"
          >
            <label htmlFor="support-fab-chat" className="sr-only">
              {isVi ? "Tin nhắn" : "Message"}
            </label>
            <input
              id="support-fab-chat"
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={isVi ? "Nhập câu hỏi của bạn..." : "Type a message..."}
              className="h-11 min-w-0 flex-1 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--focus-ring)]"
            />
            <button
              type="submit"
              aria-label={isVi ? "Gửi" : "Send"}
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Pill Toggle Button */}
      <button
        type="button"
        aria-expanded={mode !== "closed"}
        aria-label={
          mode === "closed"
            ? isVi
              ? "Mở hỗ trợ"
              : "Open support"
            : isVi
              ? "Đóng hỗ trợ"
              : "Close support"
        }
        onClick={() => setMode((prev) => (prev === "closed" ? "menu" : "closed"))}
        className="inline-flex h-13 cursor-pointer items-center gap-2 rounded-full bg-[var(--ink)] pr-5 pl-4 text-[15px] font-bold text-[var(--surface)] shadow-xl transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
      >
        {mode === "closed" ? (
          <MessageSquare className="h-5 w-5" aria-hidden="true" />
        ) : (
          <X className="h-5 w-5" aria-hidden="true" />
        )}
        <span>{mode === "closed" ? (isVi ? "Hỗ trợ" : "Support") : isVi ? "Đóng" : "Close"}</span>
      </button>
    </div>
  );
}
