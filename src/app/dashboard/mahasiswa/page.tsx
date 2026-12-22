import Link from "next/link";
import { redirect } from "next/navigation";
import { ProjectStatus, Role } from "@prisma/client";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  GitFork,
  Plus,
  Wrench,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { PROJECT_STATUS_LABELS, PROJECT_TYPE_LABELS, formatIndonesianDate } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

export default async function MahasiswaBerandaPage({
  searchParams,
}: {
  searchParams: Promise<{ estafetFrom?: string }>;
}) {
  const params = await searchParams;
  if (params.estafetFrom) {
    redirect(
      `/dashboard/mahasiswa/ajukan?parentId=${encodeURIComponent(params.estafetFrom)}`
    );
  }

  const user = await getCurrentUser();
  if (!user || user.role !== Role.MAHASISWA) {
    redirect("/login");
  }

  const myProjects = await prisma.project.findMany({
    where: { members: { some: { userId: user.id } } },
    select: {
      id: true,
      slug: true,
      title: true,
      type: true,
      status: true,
      reviewNotes: true,
      updatedAt: true,
      academicYear: { select: { kode: true } },
      supervisor: { select: { name: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  const totalCount = myProjects.length;
  const publishedCount = myProjects.filter(
    (p) => p.status === ProjectStatus.PUBLISHED
  ).length;
  const revisionProjects = myProjects.filter(
    (p) => p.status === ProjectStatus.REVISION_NEEDED
  );

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0E4DA4]">
            Ringkasan Mahasiswa
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0A1E47]">
            Beranda Karya Akademik
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pantau status verifikasi karya, tindak lanjuti catatan revisi dosen,
            atau ajukan proyek baru ke PRISMA.
          </p>
        </div>

        <Link
          href="/dashboard/mahasiswa/ajukan"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#EAB308] px-5 py-2.5 text-sm font-bold text-[#0A1E47] transition-colors hover:bg-[#FACC15]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Ajukan Karya Baru</span>
        </Link>
      </section>

      <section aria-label="Statistik karya mahasiswa" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Total Karya
            </p>
            <FolderKanban className="h-4 w-4 text-[#0A1E47]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#0A1E47]">
            {totalCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Karya milik sendiri atau tergabung sebagai anggota tim
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Terverifikasi
            </p>
            <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-700">
            {publishedCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Tayang di galeri publik &amp; siap cetak bukti terbit
          </p>
        </div>

        <div
          className={`rounded-xl border p-5 ${
            revisionProjects.length > 0
              ? "border-amber-300 bg-amber-50/70"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">
              Perlu Revisi
            </p>
            <AlertTriangle
              className={`h-4 w-4 ${
                revisionProjects.length > 0 ? "text-amber-700" : "text-slate-500"
              }`}
              aria-hidden="true"
            />
          </div>
          <p
            className={`mt-2 text-3xl font-bold tabular-nums ${
              revisionProjects.length > 0 ? "text-amber-900" : "text-slate-900"
            }`}
          >
            {revisionProjects.length}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Menunggu perbaikan sesuai catatan dosen pembimbing
          </p>
        </div>
      </section>

      {revisionProjects.length > 0 && (
        <section
          aria-labelledby="revision-alert-heading"
          className="rounded-xl border-2 border-amber-400 bg-amber-50 p-6"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-800"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <h2
                id="revision-alert-heading"
                className="text-base font-bold text-amber-950"
              >
                Perhatian: {revisionProjects.length} Karya Memerlukan Revisi Dosen
              </h2>
              <p className="mt-1 text-sm text-amber-900">
                Segera tinjau catatan pembimbing dan perbarui pengajuan Anda agar
                dapat diverifikasi kembali.
              </p>

              <ul className="mt-4 space-y-3">
                {revisionProjects.map((project) => (
                  <li
                    key={project.id}
                    className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-amber-300 bg-white p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-800">
                          {PROJECT_TYPE_LABELS[project.type]}
                        </span>
                        <span>{project.academicYear.kode}</span>
                        <span>• Pembimbing: {project.supervisor.name}</span>
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-slate-900">
                        {project.title}
                      </p>
                      <p className="mt-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
                        <span className="font-semibold">Catatan Dosen: </span>
                        {project.reviewNotes || "Mohon periksa kelengkapan narasi dan media proyek."}
                      </p>
                    </div>

                    <Link
                      href={`/dashboard/mahasiswa/ajukan?edit=${project.id}`}
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg bg-[#0A1E47] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0E4DA4]"
                    >
                      <Wrench className="h-4 w-4" aria-hidden="true" />
                      <span>Perbaiki Sekarang</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {myProjects.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h2 className="text-lg font-bold text-slate-900">
            Belum ada karya yang terdaftar pada akun Anda
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
            Mulai dengan mengajukan Skripsi, Proyek Mata Kuliah, Magang, atau
            Kompetisi baru, atau lanjutkan karya v1.0 dari Bursa Estafet.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/dashboard/mahasiswa/ajukan"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0E4DA4] px-5 text-sm font-semibold text-white hover:bg-[#0A3B80]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Ajukan Karya Pertama</span>
            </Link>
            <Link
              href="/dashboard/mahasiswa/estafet"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <GitFork className="h-4 w-4" aria-hidden="true" />
              <span>Lihat Bursa Estafet</span>
            </Link>
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              Aktivitas Karya Terbaru
            </h2>
            <Link
              href="/dashboard/mahasiswa/karya"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#0E4DA4] hover:underline"
            >
              <span>Kelola Semua Karya</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <ul className="mt-3 divide-y divide-slate-100">
            {myProjects.slice(0, 4).map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {p.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {PROJECT_TYPE_LABELS[p.type]} • {p.academicYear.kode} • Diperbarui{" "}
                    {formatIndonesianDate(p.updatedAt)}
                  </p>
                </div>
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800">
                  {PROJECT_STATUS_LABELS[p.status]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
