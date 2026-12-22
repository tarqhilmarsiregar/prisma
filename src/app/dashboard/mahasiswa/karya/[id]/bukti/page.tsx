import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ProjectStatus, Role } from "@prisma/client";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { PROJECT_TYPE_LABELS, formatIndonesianDate } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { PrintSlipButton } from "@/components/PrintSlipButton";

export default async function BuktiTerbitPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.MAHASISWA) {
    redirect("/login");
  }

  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      prodi: true,
      academicYear: true,
      supervisor: { select: { id: true, name: true, identifier: true } },
      members: {
        include: {
          user: { select: { id: true, name: true, identifier: true } },
        },
        orderBy: { id: "asc" },
      },
    },
  });

  if (
    !project ||
    project.status !== ProjectStatus.PUBLISHED ||
    !project.members.some((m) => m.userId === user.id)
  ) {
    notFound();
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    "http://localhost:3000";
  const permalink = `${baseUrl}/showcase/${project.slug}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/dashboard/mahasiswa/karya"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Karya Saya</span>
        </Link>

        <PrintSlipButton />
      </div>

      <article className="mx-auto max-w-3xl rounded-xl border-2 border-[#0A1E47] bg-white p-8 shadow-sm print:max-w-none print:border print:shadow-none">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#0A1E47] pb-6">
          <div className="flex items-center gap-4">
            <img
              src="/images/stmik-time-logo.png"
              alt="Logo STMIK TIME Medan"
              width={56}
              height={52}
              className="h-14 w-14 shrink-0 object-contain"
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0E4DA4]">
                STMIK TIME MEDAN • PRISMA
              </p>
              <h1 className="text-xl font-bold text-[#0A1E47]">
                BUKTI TERBIT KARYA AKADEMIK
              </h1>
              <p className="text-xs text-slate-600">
                Pusat Riset dan Inovasi Mahasiswa (Arsip Verifikasi Yudisium / UAS)
              </p>
            </div>
          </div>

          <span
            translate="no"
            className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>Verified by STMIK TIME</span>
          </span>
        </header>

        <section className="mt-6 space-y-5 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Judul Karya
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900">{project.title}</p>
            <p className="mt-1 text-slate-700">{project.tagline}</p>
          </div>

          <dl className="grid gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Jenis &amp; Kategori
              </dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {PROJECT_TYPE_LABELS[project.type]} • {project.category}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Program Studi &amp; Tahun
              </dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {project.prodi.nama} ({project.prodi.kode}) •{" "}
                {project.academicYear.kode}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Dosen Pembimbing (Verifikator)
              </dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {project.supervisor.name}
                {!project.supervisor.identifier.startsWith("dosen-") && (
                  <span className="ml-1.5 font-mono text-xs text-slate-600" translate="no">
                    ({project.supervisor.identifier})
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Tanggal Terverifikasi
              </dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {formatIndonesianDate(project.verifiedAt)}
              </dd>
            </div>
          </dl>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Tim Pengembang Terdaftar
            </h2>
            <table className="mt-2 w-full border-collapse border border-slate-200 text-left text-sm">
              <thead>
                <tr className="bg-slate-100 text-xs uppercase text-slate-700">
                  <th className="border border-slate-200 px-3 py-2">No</th>
                  <th className="border border-slate-200 px-3 py-2">NIM</th>
                  <th className="border border-slate-200 px-3 py-2">Nama Mahasiswa</th>
                  <th className="border border-slate-200 px-3 py-2">Peran dalam Tim</th>
                </tr>
              </thead>
              <tbody>
                {project.members.map((member, idx) => (
                  <tr key={member.id}>
                    <td className="border border-slate-200 px-3 py-2 tabular-nums">
                      {idx + 1}
                    </td>
                    <td
                      className="border border-slate-200 px-3 py-2 font-mono text-xs font-semibold"
                      translate="no"
                    >
                      {member.user.identifier}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 font-medium text-slate-900">
                      {member.user.name}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-slate-700">
                      {member.roleInTeam}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Permalink Resmi Arsip PRISMA
            </p>
            <p
              className="mt-1 break-all font-mono text-xs font-semibold text-[#0E4DA4]"
              translate="no"
            >
              {permalink}
            </p>
          </div>
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 text-xs text-slate-600">
          <p>
            Dokumen ini dihasilkan otomatis oleh sistem PRISMA STMIK TIME dan sah
            sebagai bukti publikasi karya akademik terverifikasi dosen.
          </p>
          <p className="font-mono" translate="no">
            ID: {project.id}
          </p>
        </footer>
      </article>
    </div>
  );
}
