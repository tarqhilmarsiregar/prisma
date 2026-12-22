"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProjectStatus, ProjectType } from "@prisma/client";
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  FileText,
  GitFork,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Trash2,
  X,
} from "lucide-react";
import {
  PROJECT_STATUS_LABELS,
  PROJECT_TYPE_LABELS,
  formatIndonesianDate,
} from "@/lib/labels";

export interface KaryaListItem {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  type: ProjectType;
  category: string;
  thumbnailUrl: string;
  status: ProjectStatus;
  reviewNotes: string | null;
  verifiedAt: string | null;
  updatedAt: string;
  isOpenForEstafet: boolean;
  prodi: { kode: string; nama: string };
  academicYear: { kode: string };
  supervisor: { name: string };
  members: Array<{
    id: string;
    roleInTeam: string;
    user: { identifier: string; name: string };
  }>;
}

type FilterKey =
  | "ALL"
  | "DRAFT"
  | "PENDING_REVIEW"
  | "REVISION_NEEDED"
  | "PUBLISHED";

const FILTER_TABS: Array<{ key: FilterKey; label: string }> = [
  { key: "ALL", label: "Semua" },
  { key: "DRAFT", label: "Draf" },
  { key: "PENDING_REVIEW", label: "Menunggu Kurasi" },
  { key: "REVISION_NEEDED", label: "Perlu Revisi" },
  { key: "PUBLISHED", label: "Terverifikasi" },
];

const STATUS_BADGE_CLASSES: Record<ProjectStatus, string> = {
  DRAFT: "border-slate-300 bg-slate-100 text-slate-800",
  PENDING_REVIEW: "border-amber-300 bg-amber-50 text-amber-900",
  REVISION_NEEDED: "border-red-300 bg-red-50 text-red-900",
  PUBLISHED: "border-emerald-300 bg-emerald-50 text-emerald-900",
  ARCHIVED: "border-slate-300 bg-slate-200 text-slate-700",
};

export function MahasiswaKaryaClient({
  initialProjects,
  initialFilter = "ALL",
}: {
  initialProjects: KaryaListItem[];
  initialFilter?: FilterKey;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<KaryaListItem[]>(initialProjects);
  const [activeFilter, setActiveFilter] = useState<FilterKey>(initialFilter);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notesProject, setNotesProject] = useState<KaryaListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<KaryaListItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!notesProject && !deleteTarget) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setNotesProject(null);
        setDeleteTarget(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [notesProject, deleteTarget]);

  const counts = useMemo(() => {
    return {
      ALL: projects.length,
      DRAFT: projects.filter((p) => p.status === ProjectStatus.DRAFT).length,
      PENDING_REVIEW: projects.filter((p) => p.status === ProjectStatus.PENDING_REVIEW)
        .length,
      REVISION_NEEDED: projects.filter((p) => p.status === ProjectStatus.REVISION_NEEDED)
        .length,
      PUBLISHED: projects.filter((p) => p.status === ProjectStatus.PUBLISHED).length,
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (activeFilter === "ALL") return projects;
    return projects.filter((p) => p.status === activeFilter);
  }, [projects, activeFilter]);

  function selectFilter(next: FilterKey) {
    setActiveFilter(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (next === "ALL") {
        url.searchParams.delete("status");
      } else {
        url.searchParams.set("status", next);
      }
      window.history.replaceState(null, "", url.toString());
    }
  }

  async function handleCopyPermalink(project: KaryaListItem) {
    const shareUrl = `${window.location.origin}/showcase/${project.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(project.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === project.id ? null : prev));
      }, 2200);
    } catch {
      setErrorMsg(`Gagal menyalin otomatis. Salin tautan: ${shareUrl}`);
    }
  }

  async function confirmDeleteDraft() {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/projects/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal menghapus draf.");
        return;
      }
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
      router.refresh();
    } catch {
      setErrorMsg("Gangguan jaringan saat menghapus draf.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0A1E47]">
            Karya Saya
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Seluruh karya akademik di mana Anda terdaftar sebagai pengaju atau
            anggota tim.
          </p>
        </div>

        <Link
          href="/dashboard/mahasiswa/ajukan"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0E4DA4] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0A3B80]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Ajukan Karya Baru</span>
        </Link>
      </section>

      {errorMsg && (
        <div
          role="alert"
          aria-live="polite"
          className="flex items-center gap-2.5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div
        role="tablist"
        aria-label="Filter status karya"
        className="flex flex-wrap gap-2"
      >
        {FILTER_TABS.map((tab) => {
          const active = activeFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectFilter(tab.key)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors ${
                active
                  ? "border-[#0A1E47] bg-[#0A1E47] text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                  active
                    ? "bg-[#EAB308] text-[#0A1E47]"
                    : "bg-slate-100 text-slate-800"
                }`}
              >
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {filteredProjects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h2 className="text-base font-bold text-slate-900">
            {activeFilter === "ALL"
              ? "Belum ada karya tersimpan"
              : `Tidak ada karya berstatus ${
                  FILTER_TABS.find((t) => t.key === activeFilter)?.label ?? ""
                }`}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {activeFilter === "ALL"
              ? "Buat draf baru atau kirimkan proyek akademik Anda ke dosen pembimbing."
              : "Pilih tab filter lain atau ajukan karya baru."}
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {filteredProjects.map((project) => {
            const isEditable =
              project.status === ProjectStatus.DRAFT ||
              project.status === ProjectStatus.REVISION_NEEDED;
            const isPublished = project.status === ProjectStatus.PUBLISHED;
            const isDraft = project.status === ProjectStatus.DRAFT;

            return (
              <li
                key={project.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-col gap-5 sm:flex-row">
                  <div className="aspect-video w-full shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 sm:w-52">
                    {project.thumbnailUrl ? (
                      <img
                        src={project.thumbnailUrl}
                        alt={`Thumbnail ${project.title}`}
                        width={400}
                        height={225}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center px-3 text-center text-xs font-medium text-slate-500">
                        Belum ada thumbnail
                      </div>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                            STATUS_BADGE_CLASSES[project.status]
                          }`}
                        >
                          {PROJECT_STATUS_LABELS[project.status]}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
                          {PROJECT_TYPE_LABELS[project.type]}
                        </span>
                        <span className="text-xs text-slate-600">
                          {project.prodi.kode} • {project.academicYear.kode}
                        </span>
                        {project.isOpenForEstafet && (
                          <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-900">
                            <GitFork className="h-3 w-3" aria-hidden="true" />
                            <span>Siap Estafet</span>
                          </span>
                        )}
                      </div>

                      <h2 className="mt-2 text-lg font-bold text-slate-900">
                        {project.title}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                        {project.tagline || "Ringkasan proyek belum diisi."}
                      </p>
                      <p className="mt-2 text-xs text-slate-600">
                        Pembimbing: <span className="font-semibold text-slate-800">{project.supervisor.name}</span>
                        {" • "}Tim: {project.members.length} orang
                        {project.verifiedAt &&
                          ` • Terverifikasi ${formatIndonesianDate(project.verifiedAt)}`}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3">
                      {isEditable && (
                        <Link
                          href={`/dashboard/mahasiswa/ajukan?edit=${project.id}`}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0E4DA4] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0A3B80]"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                          <span>Lanjutkan Edit</span>
                        </Link>
                      )}

                      {project.reviewNotes && (
                        <button
                          type="button"
                          onClick={() => setNotesProject(project)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-4 text-sm font-semibold text-amber-950 transition-colors hover:bg-amber-100"
                        >
                          <FileText className="h-4 w-4" aria-hidden="true" />
                          <span>Lihat Catatan Revisi</span>
                        </button>
                      )}

                      {isDraft && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(project)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          <span>Hapus Draf</span>
                        </button>
                      )}

                      {isPublished && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCopyPermalink(project)}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                          >
                            {copiedId === project.id ? (
                              <>
                                <Check
                                  className="h-4 w-4 text-emerald-700"
                                  aria-hidden="true"
                                />
                                <span>Tautan Disalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-4 w-4" aria-hidden="true" />
                                <span>Salin Permalink</span>
                              </>
                            )}
                          </button>

                          <Link
                            href={`/dashboard/mahasiswa/karya/${project.id}/bukti`}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0A1E47] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0E4DA4]"
                          >
                            <Printer className="h-4 w-4" aria-hidden="true" />
                            <span>Cetak Bukti Terbit</span>
                          </Link>

                          <Link
                            href={`/showcase/${project.slug}`}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100"
                          >
                            <ExternalLink className="h-4 w-4" aria-hidden="true" />
                            <span>Buka Halaman</span>
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {notesProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-notes-title"
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-slate-900/60 p-4"
          data-lenis-prevent
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="review-notes-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Catatan Dosen Pembimbing
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  {notesProject.title} • {notesProject.supervisor.name}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup modal catatan revisi"
                onClick={() => setNotesProject(null)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 max-h-72 overflow-y-auto overscroll-contain rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950 whitespace-pre-line">
              {notesProject.reviewNotes}
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setNotesProject(null)}
                className="min-h-[44px] rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Tutup
              </button>
              <Link
                href={`/dashboard/mahasiswa/ajukan?edit=${notesProject.id}`}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0E4DA4] px-4 text-sm font-semibold text-white hover:bg-[#0A3B80]"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                <span>Perbaiki Karya Ini</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-draft-title"
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-slate-900/60 p-4"
          data-lenis-prevent
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2
              id="delete-draft-title"
              className="text-lg font-bold text-slate-900"
            >
              Hapus Draf Karya?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Draf <span className="font-semibold text-slate-900">{deleteTarget.title}</span>{" "}
              akan dihapus permanen dan tidak dapat dipulihkan.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="min-h-[44px] rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDeleteDraft}
                disabled={deleting}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Ya, Hapus Draf</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
