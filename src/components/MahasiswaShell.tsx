"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  FolderKanban,
  GitFork,
  Home,
  LogOut,
  Menu,
  PlusCircle,
  UserCircle,
  X,
} from "lucide-react";

export interface MahasiswaShellUser {
  id: string;
  identifier: string;
  name: string;
  prodi: { id: string; kode: string; nama: string } | null;
}

const MENU_ITEMS = [
  {
    href: "/dashboard/mahasiswa",
    label: "Beranda",
    icon: Home,
    exact: true,
  },
  {
    href: "/dashboard/mahasiswa/karya",
    label: "Karya Saya",
    icon: FolderKanban,
    exact: false,
  },
  {
    href: "/dashboard/mahasiswa/ajukan",
    label: "Ajukan Karya",
    icon: PlusCircle,
    exact: false,
  },
  {
    href: "/dashboard/mahasiswa/estafet",
    label: "Bursa Estafet",
    icon: GitFork,
    exact: false,
  },
  {
    href: "/dashboard/mahasiswa/profil",
    label: "Portofolio Saya",
    icon: UserCircle,
    exact: false,
  },
] as const;

export function MahasiswaShell({
  user,
  children,
}: {
  user: MahasiswaShellUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        menuBtnRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setDrawerOpen(false);
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  function isActivePath(href: string, exact: boolean) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0A1E47] text-white">
      <div className="flex items-center justify-between gap-3 border-b border-[#1D3B76] px-5 py-4">
        <Link
          href="/dashboard/mahasiswa"
          onClick={() => setDrawerOpen(false)}
          className="flex min-h-[44px] min-w-0 items-center gap-3 rounded-lg"
        >
          <img
            src="/images/stmik-time-logo.png"
            alt="Logo STMIK TIME Medan"
            width={40}
            height={37}
            fetchPriority="high"
            className="h-9 w-10 shrink-0 object-contain drop-shadow-[0_1px_4px_rgba(255,255,255,0.2)]"
          />
          <span className="min-w-0 leading-tight" translate="no">
            <span className="block truncate text-sm font-bold tracking-tight text-white">
              PRISMA
            </span>
            <span className="block truncate text-xs font-semibold text-[#FDE047]">
              Dashboard Mahasiswa
            </span>
          </span>
        </Link>

        <button
          type="button"
          onClick={() => {
            setDrawerOpen(false);
            menuBtnRef.current?.focus();
          }}
          aria-label="Tutup menu sidebar"
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#2A4A8A] text-slate-200 hover:bg-[#132E66] hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav
        aria-label="Navigasi Dashboard Mahasiswa"
        className="flex-1 space-y-1.5 overflow-y-auto overscroll-contain px-3 py-5"
        data-lenis-prevent
      >
        {MENU_ITEMS.map((item) => {
          const active = isActivePath(item.href, item.exact);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                active
                  ? "border-l-4 border-[#EAB308] bg-[#0E4DA4] text-white"
                  : "border-l-4 border-transparent text-slate-200 hover:bg-[#132E66] hover:text-white"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? "text-[#FDE047]" : "text-slate-300"
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[#1D3B76] p-4">
        <div className="rounded-lg border border-[#1D3B76] bg-[#0F2756] p-3">
          <p className="truncate text-sm font-semibold text-white">{user.name}</p>
          <p className="mt-0.5 font-mono text-xs text-[#FDE047]" translate="no">
            NIM {user.identifier}
          </p>
          <p className="mt-1 truncate text-xs text-slate-300">
            {user.prodi
              ? `${user.prodi.nama} (${user.prodi.kode})`
              : "Prodi belum terhubung"}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 print:block print:bg-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#0A1E47] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white print:hidden"
      >
        Langsung ke konten utama
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#1D3B76] lg:block print:hidden">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi mahasiswa"
        >
          <div
            className="fixed inset-0 bg-slate-900/60"
            aria-hidden="true"
            onClick={() => {
              setDrawerOpen(false);
              menuBtnRef.current?.focus();
            }}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                ref={menuBtnRef}
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-expanded={drawerOpen}
                aria-label="Buka menu sidebar"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-[#0A1E47] hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
                <span>Menu</span>
              </button>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                  <p className="truncate text-sm font-bold text-slate-900 sm:text-base">
                    {user.name}
                  </p>
                  <span
                    translate="no"
                    className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-[#0A1E47]"
                  >
                    NIM {user.identifier}
                  </span>
                </div>
                <p className="truncate text-xs text-slate-600">
                  {user.prodi
                    ? `Program Studi ${user.prodi.nama} (${user.prodi.kode})`
                    : "Program Studi belum terhubung"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 hover:text-[#0A1E47]"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>Galeri Publik</span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0A1E47] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#0E4DA4] disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{loggingOut ? "Keluar…" : "Keluar"}</span>
              </button>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className="flex-1 px-4 py-6 sm:px-6 lg:px-8 print:p-0"
        >
          <div className="mx-auto max-w-6xl print:max-w-none">{children}</div>
        </main>
      </div>
    </div>
  );
}
