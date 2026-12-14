"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[500 Application Error]", error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 px-4 text-center">
      <div className="container-1280 max-w-xl rounded-2xl border border-neutral-200 bg-white p-8 shadow-xl sm:p-12">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600">
          <AlertTriangle className="h-8 w-8" />
        </div>

        <h1 className="mb-3 text-2xl font-bold text-neutral-900 sm:text-3xl">
          Đã xảy ra sự cố hệ thống (500)
        </h1>

        <p className="mb-4 text-neutral-600">
          Hệ thống đang gặp sự cố tạm thời khi xử lý yêu cầu của bạn. Đội ngũ kỹ thuật đã được thông
          báo để xử lý.
        </p>

        {error.digest && (
          <p className="mb-6 font-mono text-xs text-neutral-400">
            Mã định danh lỗi: {error.digest}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={() => reset()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700"
          >
            <RefreshCw className="h-4 w-4" />
            Thử Tải Lại
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-5 py-3 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
          >
            <Home className="h-4 w-4" />
            Về Trang Chủ
          </Link>
        </div>
      </div>
    </main>
  );
}
