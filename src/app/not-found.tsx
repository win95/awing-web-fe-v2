"use client";

import Link from "next/link";
import { ArrowLeft, Home } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 px-4 text-center">
      <div className="container-1280 max-w-xl rounded-2xl border border-neutral-200 bg-white p-8 shadow-xl sm:p-12">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
          <span className="font-mono text-2xl font-bold">404</span>
        </div>

        <h1 className="mb-3 text-2xl font-bold text-neutral-900 sm:text-3xl">
          Không tìm thấy trang
        </h1>

        <p className="mb-8 text-neutral-600">
          Đường dẫn bạn yêu cầu không tồn tại, đã bị gỡ bỏ hoặc đã chuyển sang địa chỉ mới. Vui lòng
          kiểm tra lại URL hoặc quay về trang chủ.
        </p>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-neutral-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-neutral-800"
          >
            <Home className="h-4 w-4" />
            Về Trang Chủ
          </Link>
          <button
            onClick={() => window.history.back()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-5 py-3 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay Lại
          </button>
        </div>
      </div>
    </main>
  );
}
