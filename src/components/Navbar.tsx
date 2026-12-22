"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { getDashboardPathForRole, type AppRole } from "@/lib/session";
import { ResetHomeLink } from "@/components/ResetHomeLink";

export interface NavbarUser {
  id: string;
  name: string;
  role: AppRole;
}

const ROLE_LABELS: Record<AppRole, string> = {
  MAHASISWA: "Mahasiswa",
  DOSEN: "Dosen Pembimbing",
  ADMIN_LPM: "Admin",
};

export function Navbar({ user }: { user: NavbarUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [isEstafetView, setIsEstafetView] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
    const syncEstafet = () => {
      const estafet = new URLSearchParams(window.location.search).get("estafet");
      setIsEstafetView(
        pathname === "/" && (estafet === "true" || estafet === "1")
      );
    };
    syncEstafet();
    window.addEventListener("popstate", syncEstafet);
    return () => window.removeEventListener("popstate", syncEstafet);
  }, [pathname]);

  function scheduleMobileClose() {
    window.setTimeout(() => setMobileOpen(false), 120);
  }

  const isGalleryActive = pathname === "/" && !isEstafetView;
  const isEstafetActive = pathname === "/" && isEstafetView;
  const dashboardHref = user ? getDashboardPathForRole(user.role) : null;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setMobileOpen(false);
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="border-b border-slate-200 border-t-[3px] border-t-[#0A1E47] bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:px-8">
        <ResetHomeLink
          onNavigate={() => setIsEstafetView(false)}
          className="flex min-h-[44px] items-center gap-3 rounded-lg pr-2"
        >
          <img
            src="/images/stmik-time-logo.png"
            alt="Logo STMIK TIME Medan"
            width={44}
            height={40}
            fetchPriority="high"
            className="h-10 w-11 shrink-0 object-contain"
          />
          <span className="flex min-w-0 flex-col leading-tight" translate="no">
            <span className="text-sm font-bold tracking-tight text-[#0A1E47] sm:text-base">
              PRISMA
            </span>
            <span className="text-xs font-medium text-slate-600">
              Pusat Riset dan Inovasi Mahasiswa
            </span>
          </span>
        </ResetHomeLink>

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-2 md:flex"
        >
          <ResetHomeLink
            onNavigate={() => setIsEstafetView(false)}
            className={`inline-flex min-h-[44px] items-center rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              isGalleryActive
                ? "bg-[#0A1E47] text-white"
                : "text-slate-700 hover:bg-slate-100 hover:text-[#0A1E47]"
            }`}
          >
            Galeri Karya
          </ResetHomeLink>

          <Link
            href="/?estafet=true"
            onClick={() => setIsEstafetView(true)}
            className={`inline-flex min-h-[44px] items-center rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              isEstafetActive
                ? "bg-[#0A1E47] text-white"
                : "text-slate-700 hover:bg-slate-100 hover:text-[#0A1E47]"
            }`}
          >
            Bursa Estafet
          </Link>

          {user && dashboardHref ? (
            <>
              <Link
                href={dashboardHref}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  pathname.startsWith("/dashboard")
                    ? "bg-[#0E4DA4] text-white"
                    : "text-slate-700 hover:bg-slate-100 hover:text-[#0A1E47]"
                }`}
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>Dashboard {ROLE_LABELS[user.role]}</span>
              </Link>

              <div className="ml-2 flex items-center gap-3 border-l border-slate-200 pl-3">
                <p className="min-w-0 truncate text-sm font-semibold text-slate-900">
                  {user.name}
                </p>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{loggingOut ? "Keluar…" : "Keluar"}</span>
                </button>
              </div>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0E4DA4] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0A3B80]"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Masuk Kampus</span>
            </Link>
          )}
        </nav>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-[#0A1E47] hover:bg-slate-50 md:hidden"
        >
          {mobileOpen ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Tutup</span>
            </>
          ) : (
            <>
              <Menu className="h-4 w-4" aria-hidden="true" />
              <span>Menu</span>
            </>
          )}
        </button>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Navigasi mobile"
          className="border-t border-slate-200 bg-slate-50 px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-2">
            <ResetHomeLink
              onNavigate={() => {
                setIsEstafetView(false);
                scheduleMobileClose();
              }}
              className={`flex min-h-[44px] items-center rounded-lg px-3.5 text-sm font-medium ${
                isGalleryActive
                  ? "bg-[#0A1E47] text-white"
                  : "border border-slate-200 bg-white text-slate-800"
              }`}
            >
              Galeri Karya
            </ResetHomeLink>

            <Link
              href="/?estafet=true"
              onClick={() => {
                setIsEstafetView(true);
                scheduleMobileClose();
              }}
              className={`flex min-h-[44px] items-center rounded-lg px-3.5 text-sm font-medium ${
                isEstafetActive
                  ? "bg-[#0A1E47] text-white"
                  : "border border-slate-200 bg-white text-slate-800"
              }`}
            >
              Bursa Estafet
            </Link>

            {user && dashboardHref ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={scheduleMobileClose}
                  className={`flex min-h-[44px] items-center gap-2 rounded-lg px-3.5 text-sm font-medium ${
                    pathname.startsWith("/dashboard")
                      ? "bg-[#0E4DA4] text-white"
                      : "border border-slate-200 bg-white text-slate-800"
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  <span>Dashboard {ROLE_LABELS[user.role]}</span>
                </Link>

                <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {user.name}
                    </p>
                    <p className="text-xs text-slate-600">
                      {ROLE_LABELS[user.role]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{loggingOut ? "Keluar…" : "Keluar"}</span>
                  </button>
                </div>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0E4DA4] px-4 text-sm font-semibold text-white hover:bg-[#0A3B80]"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Masuk Kampus</span>
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
