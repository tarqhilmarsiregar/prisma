"use client";

import { Printer } from "lucide-react";

export function PrintSlipButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0A1E47] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0E4DA4]"
    >
      <Printer className="h-4 w-4" aria-hidden="true" />
      <span>Cetak / Simpan PDF</span>
    </button>
  );
}
