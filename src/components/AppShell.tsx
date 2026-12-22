"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Navbar, type NavbarUser } from "@/components/Navbar";

/**
 * Renders the public Navbar and Footer outside dedicated dashboard shells.
 */
export function AppShell({
  user,
  footer,
  children,
}: {
  user: NavbarUser | null;
  footer: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const isDedicatedShell =
    pathname.startsWith("/dashboard/mahasiswa") ||
    pathname.startsWith("/dashboard/admin") ||
    pathname.startsWith("/dashboard/lpm");

  if (isDedicatedShell) {
    return <div className="min-h-screen">{children}</div>;
  }

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#0A1E47] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
      >
        Langsung ke konten utama
      </a>

      <div className="flex min-h-screen flex-col overflow-x-hidden">
        <Navbar user={user} />
        <div className="flex-1">{children}</div>
        {footer}
      </div>
    </>
  );
}
