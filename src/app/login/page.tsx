import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;

  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-[calc(100vh-140px)] max-w-5xl items-center justify-center px-4 py-12 sm:px-6"
    >
      <div className="grid w-full max-w-4xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:grid-cols-5">
        <section className="flex flex-col justify-center border-b-2 border-[#EAB308] bg-[#0A1E47] p-8 text-white md:col-span-2 md:border-b-0 md:border-r-2">
          <div>
            <div className="flex items-center gap-3.5">
              <img
                src="/images/stmik-time-logo.png"
                alt="Logo STMIK TIME Medan"
                width={64}
                height={59}
                fetchPriority="high"
                className="h-14 w-16 shrink-0 object-contain drop-shadow-[0_1px_5px_rgba(255,255,255,0.24)]"
              />
              <div translate="no">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#FDE047]">
                  STMIK TIME Medan
                </p>
                <p className="text-sm font-bold text-white">
                  PRISMA
                </p>
              </div>
            </div>

            <h1 className="mt-6 text-2xl font-bold tracking-tight">
              Pusat Riset dan Inovasi Mahasiswa
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-200">
              Masuk menggunakan akun Kampus STMIK TIME (NIM untuk Mahasiswa,
              NIDN untuk Dosen) atau akun lokal Admin yang terdaftar.
            </p>
          </div>
        </section>

        <section className="p-8 md:col-span-3">
          <h2 className="text-xl font-bold text-[#0A1E47]">
            Masuk ke PRISMA
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Sesi Anda diamankan dengan cookie terenkripsi HttpOnly.
          </p>

          <div className="mt-6">
            <LoginForm nextPath={params.next} />
          </div>

          <div className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-600">
            <span>Ingin melihat karya yang sudah terverifikasi? </span>
            <Link
              href="/"
              className="font-semibold text-[#0E4DA4] underline-offset-2 hover:underline"
            >
              Kembali ke Galeri Publik
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
