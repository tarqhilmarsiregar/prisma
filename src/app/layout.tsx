import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { MotionProvider } from "@/components/MotionProvider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-plus-jakarta",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "PRISMA (Pusat Riset dan Inovasi Mahasiswa) | STMIK TIME",
  description:
    "PRISMA (Pusat Riset dan Inovasi Mahasiswa) STMIK TIME Medan: arsip karya akademik terverifikasi dosen dan basis data akreditasi LAM INFOKOM.",
};

export const viewport: Viewport = {
  themeColor: "#0a1e47",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <MotionProvider>
          <AppShell
            user={
              user
                ? {
                    id: user.id,
                    name: user.name,
                    role: user.role,
                  }
                : null
            }
            footer={
              <footer className="border-t-2 border-[#0A1E47] bg-white">
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-slate-600 sm:px-6 lg:px-8">
                  <div className="flex items-center gap-3">
                    <img
                      src="/images/stmik-time-logo.png"
                      alt="Logo STMIK TIME Medan"
                      width={40}
                      height={37}
                      className="h-9 w-10 shrink-0 object-contain"
                    />
                    <div>
                      <p className="font-bold text-[#0A1E47]" translate="no">
                        PRISMA
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Pusat Riset dan Inovasi Mahasiswa • STMIK TIME Medan
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/"
                      className="inline-flex min-h-[44px] items-center rounded-lg px-2 text-sm font-medium text-slate-700 hover:text-[#0A1E47]"
                    >
                      Galeri Karya
                    </Link>
                    <Link
                      href="/login"
                      className="inline-flex min-h-[44px] items-center rounded-lg px-2 text-sm font-medium text-slate-700 hover:text-[#0A1E47]"
                    >
                      Portal Kampus
                    </Link>
                  </div>
                </div>
              </footer>
            }
          >
            {children}
          </AppShell>
        </MotionProvider>
      </body>
    </html>
  );
}
