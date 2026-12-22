"use client";

import { useState } from "react";
import Link from "next/link";
import { ProjectStatus } from "@prisma/client";
import {
  ArrowRight,
  Download,
  FolderKanban,
  GraduationCap,
  Users,
} from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import type {
  AdminProdiItem,
  AdminProjectItem,
  AdminYearItem,
} from "@/lib/admin-data";

/**
 * Admin overview dashboard with LAM INFOKOM Kriteria 9 CSV export and Prodi x Year matrix.
 */
export function AdminOverviewClient({
  prodiList,
  yearList,
  projects,
  totalUsers,
}: {
  prodiList: AdminProdiItem[];
  yearList: AdminYearItem[];
  projects: AdminProjectItem[];
  totalUsers: number;
}) {
  const [csvProdiId, setCsvProdiId] = useState("");
  const [csvYearId, setCsvYearId] = useState("");
  const [csvStatus, setCsvStatus] = useState("PUBLISHED");

  const publishedCount = projects.filter(
    (p) => p.status === ProjectStatus.PUBLISHED
  ).length;
  const pendingCount = projects.filter(
    (p) => p.status === ProjectStatus.PENDING_REVIEW
  ).length;
  const estafetCount = projects.filter(
    (p) => p.status === ProjectStatus.PUBLISHED && p.isOpenForEstafet
  ).length;

  const matrixRows = prodiList.flatMap((prodi) =>
    yearList.map((yr) => {
      const matching = projects.filter(
        (p) => p.prodiId === prodi.id && p.academicYearId === yr.id
      );
      return {
        key: `${prodi.id}-${yr.id}`,
        prodiLabel: `${prodi.nama} (${prodi.kode})`,
        yearLabel: yr.kode,
        isActiveYear: yr.isActive,
        total: matching.length,
        published: matching.filter((p) => p.status === ProjectStatus.PUBLISHED)
          .length,
        pending: matching.filter(
          (p) => p.status === ProjectStatus.PENDING_REVIEW
        ).length,
        estafet: matching.filter(
          (p) => p.status === ProjectStatus.PUBLISHED && p.isOpenForEstafet
        ).length,
      };
    })
  );

  const csvParams = new URLSearchParams();
  if (csvProdiId) csvParams.set("prodiId", csvProdiId);
  if (csvYearId) csvParams.set("academicYearId", csvYearId);
  csvParams.set("status", csvStatus);
  const csvDownloadHref = `/api/lpm/export-csv?${csvParams.toString()}`;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Dashboard Admin &amp; Akreditasi LAM INFOKOM
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Rekapitulasi karya mahasiswa per Program Studi, pengelolaan master
            data kampus, dan ekspor CSV laporan Kriteria 9.
          </p>
        </div>
      </header>

      <section
        aria-label="Ringkasan statistik sistem"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Total Karya Terdaftar
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#0A1E47]">
            {projects.length}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {pendingCount} menunggu kurasi dosen
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Karya Terpublikasi
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-700">
            {publishedCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Tampil di galeri &amp; siap ekspor audit
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Siap Estafet v2.0
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#0E4DA4]">
            {estafetCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Proyek terbit terbuka untuk regenerasi
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Pengguna &amp; Prodi
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
            {totalUsers}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Tersebar di {prodiList.length} Program Studi
          </p>
        </div>
      </section>

      <section
        aria-labelledby="export-heading"
        className="rounded-xl border border-[#23437F] border-b-2 border-b-[#EAB308] bg-[#0A1E47] p-6 text-white"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="export-heading" className="text-lg font-bold">
              Ekspor CSV LAM INFOKOM Kriteria 9
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Format UTF-8 BOM siap buka di Excel berisi Tahun, Prodi, Judul,
              Jenis, Mahasiswa &amp; NIM, Dosen Pembimbing, dan Permalink
              Terverifikasi.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-4">
          <div className="min-w-0">
            <label
              htmlFor="csv-prodi"
              className="block text-xs font-semibold text-slate-300"
            >
              Filter Program Studi
            </label>
            <CustomSelect
              id="csv-prodi"
              variant="dark"
              value={csvProdiId}
              onChange={setCsvProdiId}
              className="mt-1.5"
              options={[
                { value: "", label: "Semua Program Studi" },
                ...prodiList.map((p) => ({
                  value: p.id,
                  label: `${p.nama} (${p.kode})`,
                })),
              ]}
            />
          </div>

          <div className="min-w-0">
            <label
              htmlFor="csv-year"
              className="block text-xs font-semibold text-slate-300"
            >
              Filter Tahun Akademik
            </label>
            <CustomSelect
              id="csv-year"
              variant="dark"
              value={csvYearId}
              onChange={setCsvYearId}
              className="mt-1.5"
              options={[
                { value: "", label: "Semua Tahun Akademik" },
                ...yearList.map((y) => ({
                  value: y.id,
                  label: y.kode,
                })),
              ]}
            />
          </div>

          <div className="min-w-0">
            <label
              htmlFor="csv-status"
              className="block text-xs font-semibold text-slate-300"
            >
              Filter Status Karya
            </label>
            <CustomSelect
              id="csv-status"
              variant="dark"
              value={csvStatus}
              onChange={setCsvStatus}
              className="mt-1.5"
              options={[
                { value: "PUBLISHED", label: "Terpublikasi (Default Audit)" },
                { value: "ALL", label: "Semua Status" },
                { value: "PENDING_REVIEW", label: "Menunggu Review" },
                { value: "REVISION_NEEDED", label: "Perlu Revisi" },
                { value: "ARCHIVED", label: "Diarsipkan" },
              ]}
            />
          </div>

          <div className="flex items-end">
            <a
              href={csvDownloadHref}
              download
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Unduh CSV Kriteria 9</span>
            </a>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="metrics-heading"
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <h2 id="metrics-heading" className="text-lg font-bold text-slate-900">
          Ringkasan Karya per Program Studi &amp; Tahun Akademik
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-600">
                <th className="py-3 pr-4">Program Studi</th>
                <th className="py-3 pr-4">Tahun Akademik</th>
                <th className="py-3 pr-4">Total Karya</th>
                <th className="py-3 pr-4">Terpublikasi</th>
                <th className="py-3 pr-4">Menunggu Review</th>
                <th className="py-3">Siap Estafet</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matrixRows.map((row) => (
                <tr key={row.key}>
                  <td className="py-3 pr-4 font-medium text-slate-900">
                    {row.prodiLabel}
                  </td>
                  <td className="py-3 pr-4 text-slate-700">
                    {row.yearLabel}{" "}
                    {row.isActiveYear && (
                      <span className="ml-1 rounded bg-blue-50 px-1.5 py-0.5 text-xs font-semibold text-blue-800">
                        Aktif
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4 font-semibold tabular-nums">
                    {row.total}
                  </td>
                  <td className="py-3 pr-4 font-semibold tabular-nums text-emerald-800">
                    {row.published}
                  </td>
                  <td className="py-3 pr-4 tabular-nums text-amber-800">
                    {row.pending}
                  </td>
                  <td className="py-3 tabular-nums text-blue-800">
                    {row.estafet}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section
        aria-label="Pintasan pengelolaan admin"
        className="grid gap-4 md:grid-cols-3"
      >
        <Link
          href="/dashboard/admin/proyek"
          className="group flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#0E4DA4]"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-slate-100 p-2.5 text-[#0A1E47]">
              <FolderKanban className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-slate-900">Tata Kelola Proyek</p>
              <p className="text-xs text-slate-600">
                Sorotan, Estafet &amp; arsip karya
              </p>
            </div>
          </div>
          <ArrowRight
            className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0E4DA4]"
            aria-hidden="true"
          />
        </Link>

        <Link
          href="/dashboard/admin/prodi"
          className="group flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#0E4DA4]"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-slate-100 p-2.5 text-[#0A1E47]">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-slate-900">Program Studi</p>
              <p className="text-xs text-slate-600">
                Kelola data prodi kampus
              </p>
            </div>
          </div>
          <ArrowRight
            className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0E4DA4]"
            aria-hidden="true"
          />
        </Link>

        <Link
          href="/dashboard/admin/pengguna"
          className="group flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#0E4DA4]"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-slate-100 p-2.5 text-[#0A1E47]">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-slate-900">Pengguna &amp; Dosen</p>
              <p className="text-xs text-slate-600">
                Akun lokal &amp; sinkron portal
              </p>
            </div>
          </div>
          <ArrowRight
            className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0E4DA4]"
            aria-hidden="true"
          />
        </Link>
      </section>
    </div>
  );
}
