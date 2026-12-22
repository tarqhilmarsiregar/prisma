"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyPermalinkButton({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const baseUrl =
      typeof window !== "undefined" ? window.location.origin : "";
    const url = `${baseUrl}/showcase/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-live="polite"
      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100"
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <span className="text-emerald-800">Permalink Disalin untuk CV</span>
        </>
      ) : (
        <>
          <Copy className="h-4 w-4 text-slate-700" aria-hidden="true" />
          <span>Salin Permalink untuk CV / LinkedIn</span>
        </>
      )}
    </button>
  );
}
