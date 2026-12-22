"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProjectStatus } from "@prisma/client";
import {
  Archive,
  ExternalLink,
  GitFork,
  MessageSquareWarning,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import { AdminStatusBanner } from "@/components/admin/AdminStatusBanner";
import type {
  AdminProdiItem,
  AdminProjectItem,
  AdminYearItem,
} from "@/lib/admin-data";
import {
  PROJECT_STATUS_LABELS,
  PROJECT_TYPE_LABELS,
  formatIndonesianDate,
} from "@/lib/labels";

const PAGE_SIZE = 15;

/**
 * Admin moderation table with search, multi-filter, pagination, and Sorotan/Estafet/Archive controls.
 */
export function AdminProjectsClient({
  initialProjects,
  prodiList,
  yearList,
}: {
  initialProjects: AdminProjectItem[];
  prodiList: AdminProdiItem[];
  yearList: AdminYearItem[];
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<AdminProjectItem[]>(initialProjects);
  const [searchQuery, setSearchQuery] = useState("");
  const [prodiFilter, setProdiFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [revisionTarget, setRevisionTarget] = useState<AdminProjectItem | null>(
    null
  );
  const [revisionNotes, setRevisionNotes] = useState("");

  useEffect(() => {
    if (!revisionTarget) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setRevisionTarget(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [revisionTarget]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (prodiFilter && p.prodiId !== prodiFilter) return false;
      if (yearFilter && p.academicYearId !== yearFilter) return false;
      if (statusFilter && p.status !== statusFilter) return false;
      if (!q) return true;
      const memberMatch = p.members.some(
        (m) =>
          m.user.name.toLowerCase().includes(q) ||
          m.user.identifier.toLowerCase().includes(q)
      );
      return (
        p.title.toLowerCase().includes(q) ||
        p.supervisor.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        memberMatch
      );
    });
  }, [projects, searchQuery, prodiFilter, yearFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedProjects = filteredProjects.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const hasFilters = Boolean(
    searchQuery.trim() || prodiFilter || yearFilter || statusFilter
  );

  function resetFilters() {
    setSearchQuery("");
    setProdiFilter("");
    setYearFilter("");
    setStatusFilter("");
    setPage(1);
  }

  async function handleUpdateProject(
    projectId: string,
    patch: {
      status?: "PUBLISHED" | "REVISION_NEEDED" | "ARCHIVED";
      reviewNotes?: string | null;
      isFeatured?: boolean;
      isOpenForEstafet?: boolean;
    },
    successText = "Status tata kelola proyek diperbarui."
  ): Promise<boolean> {
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/lpm/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal memperbarui proyek.");
        return false;
      }
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                status: data.project.status,
                reviewNotes: data.project.reviewNotes ?? null,
                isFeatured: data.project.isFeatured,
                isOpenForEstafet: data.project.isOpenForEstafet,
                verifiedAt: data.project.verifiedAt ?? null,
              }
            : p
        )
      );
      setFeedback(successText);
      router.refresh();
      return true;
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitRevision(e: FormEvent) {
    e.preventDefault();
    if (!revisionTarget) return;
    const ok = await handleUpdateProject(
      revisionTarget.id,
      {
        status: "REVISION_NEEDED",
        reviewNotes: revisionNotes.trim(),
      },
      `Catatan revisi dikirim untuk proyek "${revisionTarget.title}".`
    );
    if (ok) {
      setRevisionTarget(null);
      setRevisionNotes("");
    }
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">
          Tata Kelola &amp; Moderasi Proyek
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Atur karya sorotan beranda, status keterbukaan Estafet v2.0, serta
          pengarsipan atau publikasi ulang karya.
        </p>
      </header>

      <AdminStatusBanner feedback={feedback} errorMsg={errorMsg} />

      <section
        aria-label="Filter proyek admin"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
          <div className="min-w-0 sm:col-span-2 lg:col-span-4">
            <label
              htmlFor="admin-proj-search"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Cari Judul, Mahasiswa, atau Pembimbing
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="admin-proj-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari proyek atau NIM…"
                className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
              />
            </div>
          </div>

          <div className="min-w-0 lg:col-span-3">
            <label
              htmlFor="admin-proj-prodi"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Program Studi
            </label>
            <CustomSelect
              id="admin-proj-prodi"
              value={prodiFilter}
              onChange={(val) => {
                setProdiFilter(val);
                setPage(1);
              }}
              className="mt-1.5"
              options={[
                { value: "", label: "Semua Prodi" },
                ...prodiList.map((p) => ({
                  value: p.id,
                  label: `${p.nama} (${p.kode})`,
                })),
              ]}
            />
          </div>

          <div className="min-w-0 lg:col-span-2">
            <label
              htmlFor="admin-proj-year"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Tahun
            </label>
            <CustomSelect
              id="admin-proj-year"
              value={yearFilter}
              onChange={(val) => {
                setYearFilter(val);
                setPage(1);
              }}
              className="mt-1.5"
              options={[
                { value: "", label: "Semua Tahun" },
                ...yearList.map((y) => ({
                  value: y.id,
                  label: y.kode,
                })),
              ]}
            />
          </div>

          <div className="min-w-0 lg:col-span-3">
            <label
              htmlFor="admin-proj-status"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Status
            </label>
            <CustomSelect
              id="admin-proj-status"
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
              className="mt-1.5"
              options={[
                { value: "", label: "Semua Status" },
                { value: ProjectStatus.PUBLISHED, label: "Terpublikasi" },
                { value: ProjectStatus.PENDING_REVIEW, label: "Menunggu Review" },
                { value: ProjectStatus.REVISION_NEEDED, label: "Perlu Revisi" },
                { value: ProjectStatus.DRAFT, label: "Draf" },
                { value: ProjectStatus.ARCHIVED, label: "Diarsipkan" },
              ]}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <p>
            Menampilkan{" "}
            <span className="font-semibold text-slate-900">
              {filteredProjects.length}
            </span>{" "}
            dari {projects.length} proyek
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        {paginatedProjects.length === 0 ? (
          <p className="text-sm text-slate-600">
            {projects.length === 0
              ? "Belum ada proyek terdaftar dalam sistem."
              : "Tidak ada proyek yang cocok dengan filter pencarian."}
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-600">
                    <th className="py-3 pr-4">Judul &amp; Prodi</th>
                    <th className="py-3 pr-4">Pembimbing</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Sorotan / Estafet</th>
                    <th className="py-3">Aksi Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedProjects.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3.5 pr-4">
                        <Link
                          href={`/showcase/${p.slug}`}
                          className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-[#0E4DA4]"
                        >
                          <span>{p.title}</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <p className="text-xs text-slate-600">
                          {PROJECT_TYPE_LABELS[p.type]} • {p.prodi.kode} •{" "}
                          {p.academicYear.kode}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-700">
                        <p className="font-medium text-slate-900">
                          {p.supervisor.name}
                        </p>
                        <p>{formatIndonesianDate(p.verifiedAt)}</p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
                          {PROJECT_STATUS_LABELS[p.status]}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleUpdateProject(p.id, {
                                isFeatured: !p.isFeatured,
                              })
                            }
                            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                              p.isFeatured
                                ? "border-amber-400 bg-amber-50 text-amber-900"
                                : "border-slate-300 bg-white text-slate-700"
                            }`}
                          >
                            <Star className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{p.isFeatured ? "Sorotan" : "Biasa"}</span>
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleUpdateProject(p.id, {
                                isOpenForEstafet: !p.isOpenForEstafet,
                              })
                            }
                            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                              p.isOpenForEstafet
                                ? "border-blue-300 bg-blue-50 text-blue-900"
                                : "border-slate-300 bg-white text-slate-700"
                            }`}
                          >
                            <GitFork className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {p.isOpenForEstafet
                                ? "Estafet Aktif"
                                : "Estafet Mati"}
                            </span>
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {(p.status === ProjectStatus.PENDING_REVIEW ||
                            p.status === ProjectStatus.REVISION_NEEDED) && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleUpdateProject(
                                    p.id,
                                    { status: "PUBLISHED" },
                                    `Proyek "${p.title}" diverifikasi dan diterbitkan ke galeri.`
                                  )
                                }
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                              >
                                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Verifikasi &amp; Terbitkan</span>
                              </button>

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setRevisionTarget(p);
                                  setRevisionNotes(p.reviewNotes ?? "");
                                }}
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-60"
                              >
                                <MessageSquareWarning
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Minta Revisi</span>
                              </button>
                            </>
                          )}

                          {p.status !== ProjectStatus.ARCHIVED ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleUpdateProject(p.id, { status: "ARCHIVED" })
                              }
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
                            >
                              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Arsipkan</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleUpdateProject(
                                  p.id,
                                  { status: "PUBLISHED" },
                                  `Proyek "${p.title}" dipublikasikan ulang.`
                                )
                              }
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Publikasikan</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Navigasi halaman proyek admin"
                className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-sm"
              >
                <p className="text-xs text-slate-600">
                  Halaman {currentPage} dari {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Berikutnya
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </section>

      {revisionTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-revision-title"
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-slate-900/60 p-4"
        >
          <form
            onSubmit={handleSubmitRevision}
            className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-lg"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="admin-revision-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Minta Revisi Proyek
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  {revisionTarget.title}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup modal revisi proyek"
                onClick={() => setRevisionTarget(null)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div>
              <label
                htmlFor="admin-revision-notes"
                className="block text-sm font-semibold text-slate-900"
              >
                Catatan Revisi (Min. 5 karakter)
              </label>
              <textarea
                id="admin-revision-notes"
                rows={4}
                required
                minLength={5}
                value={revisionNotes}
                onChange={(e) => setRevisionNotes(e.target.value)}
                placeholder="Jelaskan bagian yang perlu diperbaiki mahasiswa…"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRevisionTarget(null)}
                className="min-h-[44px] rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] rounded-lg bg-amber-700 px-4 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
              >
                {busy ? "Mengirim…" : "Kirim Catatan Revisi"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
