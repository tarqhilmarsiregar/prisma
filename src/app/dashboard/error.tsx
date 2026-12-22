"use client";

import Link from "next/link";
import { AlertCircle } from "lucide-react";

export default function DashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      id="main-content"
      className="mx-auto max-w-2xl px-4 py-14 text-center"
    >
      <div className="rounded-xl border border-red-200 bg-white p-8">
        <AlertCircle
          className="mx-auto h-8 w-8 text-red-700"
          aria-hidden="true"
        />
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Dashboard tidak dapat dimuat
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Periksa koneksi database atau muat ulang sesi Anda untuk melanjutkan.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[#0E4DA4] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0A3B80]"
          >
            Coba Lagi
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Ke Galeri Publik
          </Link>
        </div>
      </div>
    </main>
  );
}
