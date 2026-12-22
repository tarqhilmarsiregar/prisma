"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProjectStatus, ProjectType } from "@prisma/client";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  GitFork,
  MessageSquareWarning,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import {
  PROJECT_STATUS_LABELS,
  PROJECT_TYPE_LABELS,
  formatIndonesianDate,
} from "@/lib/labels";

export interface DosenProjectItem {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  problemStatement: string;
  solutionDescription: string;
  type: ProjectType;
  category: string;
  techStack: string[];
  thumbnailUrl: string;
  demoVideoUrl: string;
  status: ProjectStatus;
  reviewNotes: string | null;
  verifiedAt: string | null;
  isFeatured: boolean;
  isOpenForEstafet: boolean;
  prodi: { kode: string; nama: string };
  academicYear: { kode: string };
  members: Array<{
    id: string;
    roleInTeam: string;
    user: { id: string; identifier: string; name: string };
  }>;
}

type QueueTab = "PENDING_REVIEW" | "REVISION_NEEDED" | "PUBLISHED" | "ALL";

export function DosenDashboardClient({
  dosenName,
  initialProjects,
  initialTab = "PENDING_REVIEW",
}: {
  dosenName: string;
  initialProjects: DosenProjectItem[];
  initialTab?: QueueTab;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<DosenProjectItem[]>(initialProjects);
  const [activeTab, setActiveTab] = useState<QueueTab>(initialTab);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [revisionTarget, setRevisionTarget] = useState<DosenProjectItem | null>(null);
  const [revisionNotes, setRevisionNotes] = useState("");
  const revisionTextareaRef = useRef<HTMLTextAreaElement>(null);
  const revisionTriggerRef = useRef<HTMLButtonElement | null>(null);

  function selectTab(nextTab: QueueTab) {
    setActiveTab(nextTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", nextTab);
      window.history.replaceState(null, "", url.toString());
    }
  }

  function closeRevisionModal() {
    setRevisionTarget(null);
    setRevisionNotes("");
    setTimeout(() => revisionTriggerRef.current?.focus(), 0);
  }

  useEffect(() => {
    if (!revisionTarget) return;
    revisionTextareaRef.current?.focus();
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        closeRevisionModal();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [revisionTarget]);

  const counts = {
    PENDING_REVIEW: projects.filter((p) => p.status === ProjectStatus.PENDING_REVIEW).length,
    REVISION_NEEDED: projects.filter((p) => p.status === ProjectStatus.REVISION_NEEDED).length,
    PUBLISHED: projects.filter((p) => p.status === ProjectStatus.PUBLISHED).length,
    ALL: projects.length,
  };

  const visibleProjects = projects.filter((p) =>
    activeTab === "ALL" ? true : p.status === activeTab
  );

  async function handleApprove(project: DosenProjectItem) {
    setBusyId(project.id);
    setErrorMessage(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/dosen/projects/${project.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error ?? "Gagal menyetujui proyek.");
        return;
      }

      setProjects((prev) =>
        prev.map((item) =>
          item.id === project.id
            ? {
                ...item,
                status: ProjectStatus.PUBLISHED,
                verifiedAt: data.project.verifiedAt ?? new Date().toISOString(),
              }
            : item
        )
      );
      setFeedback(`Proyek "${project.title}" resmi diverifikasi dan dipublikasikan.`);
      router.refresh();
    } catch {
      setErrorMessage("Terjadi kesalahan jaringan saat menyetujui proyek.");
    } finally {
      setBusyId(null);
    }
  }

  async function submitRevision() {
    if (!revisionTarget) return;
    if (revisionNotes.trim().length < 5) {
      setErrorMessage("Tuliskan catatan revisi minimal 5 karakter.");
      return;
    }

    setBusyId(revisionTarget.id);
    setErrorMessage(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/dosen/projects/${revisionTarget.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "request_revision",
          reviewNotes: revisionNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error ?? "Gagal mengirim permintaan revisi.");
        return;
      }

      const targetTitle = revisionTarget.title;
      setProjects((prev) =>
        prev.map((item) =>
          item.id === revisionTarget.id
            ? {
                ...item,
                status: ProjectStatus.REVISION_NEEDED,
                verifiedAt: null,
                reviewNotes: revisionNotes.trim(),
              }
            : item
        )
      );
      setRevisionTarget(null);
      setRevisionNotes("");
      setFeedback(`Catatan revisi untuk "${targetTitle}" telah dikirim ke mahasiswa.`);
      router.refresh();
    } catch {
      setErrorMessage("Terjadi kesalahan jaringan saat mengirim revisi.");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleFlag(
    project: DosenProjectItem,
    field: "isFeatured" | "isOpenForEstafet"
  ) {
    const nextValue = !project[field];
    setBusyId(project.id);
    setErrorMessage(null);

    try {
      const res = await fetch(`/api/dosen/projects/${project.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_flags",
          [field]: nextValue,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error ?? "Gagal mengubah status proyek.");
        return;
      }

      setProjects((prev) =>
        prev.map((item) =>
          item.id === project.id ? { ...item, [field]: nextValue } : item
        )
      );
      router.refresh();
    } catch {
      setErrorMessage("Terjadi kesalahan jaringan saat memperbarui flag proyek.");
    } finally {
      setBusyId(null);
    }
  }

  const tabs: Array<{ key: QueueTab; label: string }> = [
    { key: "PENDING_REVIEW", label: "Perlu Review" },
    { key: "REVISION_NEEDED", label: "Perlu Revisi" },
    { key: "PUBLISHED", label: "Terpublikasi" },
    { key: "ALL", label: "Semua Bimbingan" },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Kurasi Proyek Dosen Pembimbing
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Dosen Pembimbing: <strong>{dosenName}</strong>. Verifikasi kelayakan
            proyek mahasiswa sebelum tampil di galeri resmi STMIK TIME.
          </p>
        </div>

        <div className="flex items-center gap-3 text-sm">
          <span className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900">
            Antrean Review: {counts.PENDING_REVIEW}
          </span>
          <span className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-900">
            Terpublikasi: {counts.PUBLISHED}
          </span>
        </div>
      </header>

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-medium text-emerald-950"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          aria-live="polite"
          className="flex items-center gap-2.5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div role="tablist" aria-label="Filter status antrean kurasi" className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => selectTab(tab.key)}
              className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold transition-colors ${
                isSelected
                  ? "bg-[#0A1E47] text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {tab.label} ({counts[tab.key]})
            </button>
          );
        })}
      </div>

      {visibleProjects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h2 className="text-base font-bold text-slate-900">
            Tidak ada proyek pada kategori ini
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Pilih tab lain untuk meninjau karya bimbingan Anda yang sudah
            terverifikasi atau berstatus revisi.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {visibleProjects.map((project) => {
            const isBusy = busyId === project.id;

            return (
              <article
                key={project.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="grid gap-6 p-6 lg:grid-cols-12">
                  <div className="lg:col-span-4">
                    <div className="aspect-video w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
                      <img
                        src={project.thumbnailUrl}
                        alt={`Thumbnail ${project.title}`}
                        width={800}
                        height={450}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link
                        href={`/showcase/${project.slug}`}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900 hover:bg-slate-50"
                      >
                        <span>Pratinjau Halaman &amp; Video</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>

                  <div className="space-y-4 lg:col-span-8">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
                          {PROJECT_STATUS_LABELS[project.status]}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                          {PROJECT_TYPE_LABELS[project.type]}
                        </span>
                        <span className="text-xs font-medium text-slate-600">
                          {project.prodi.nama} ({project.academicYear.kode})
                        </span>
                      </div>
                      {project.verifiedAt && (
                        <span className="text-xs font-medium text-emerald-800">
                          Diverifikasi {formatIndonesianDate(project.verifiedAt)}
                        </span>
                      )}
                    </div>

                    <div>
                      <h2 className="text-xl font-bold text-slate-900">
                        {project.title}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">{project.tagline}</p>
                    </div>

                    <div className="grid gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
                      <div>
                        <p className="font-bold text-slate-900">Rumusan Masalah</p>
                        <p className="mt-1 line-clamp-4 leading-relaxed text-slate-700">
                          {project.problemStatement}
                        </p>
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">Solusi &amp; Implementasi</p>
                        <p className="mt-1 line-clamp-4 leading-relaxed text-slate-700">
                          {project.solutionDescription}
                        </p>
                      </div>
                    </div>

                    <div className="text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">Tim Mahasiswa: </span>
                      {project.members
                        .map((m) => `${m.user.name} (${m.user.identifier} - ${m.roleInTeam})`)
                        .join(", ")}
                    </div>

                    {project.reviewNotes && (
                      <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                        <strong>Catatan Sebelumnya:</strong> {project.reviewNotes}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={project.isFeatured}
                          disabled={isBusy}
                          onClick={() => toggleFlag(project, "isFeatured")}
                          className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                            project.isFeatured
                              ? "border-amber-400 bg-amber-50 text-amber-950"
                              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <Star className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            Sorotan Kampus: {project.isFeatured ? "Aktif" : "Mati"}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={project.isOpenForEstafet}
                          disabled={isBusy}
                          onClick={() => toggleFlag(project, "isOpenForEstafet")}
                          className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                            project.isOpenForEstafet
                              ? "border-blue-300 bg-blue-50 text-blue-950"
                              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <GitFork className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            Estafet v2.0: {project.isOpenForEstafet ? "Terbuka" : "Tertutup"}
                          </span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {project.status !== ProjectStatus.ARCHIVED && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={(e) => {
                              revisionTriggerRef.current = e.currentTarget;
                              setRevisionTarget(project);
                              setRevisionNotes(project.reviewNotes ?? "");
                            }}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-50 disabled:opacity-60"
                          >
                            <MessageSquareWarning className="h-4 w-4" aria-hidden="true" />
                            <span>Minta Revisi</span>
                          </button>
                        )}

                        {project.status !== ProjectStatus.PUBLISHED &&
                          project.status !== ProjectStatus.ARCHIVED && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleApprove(project)}
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                            >
                              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                              <span>Setujui 1-Klik &amp; Publikasikan</span>
                            </button>
                          )}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {revisionTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="revision-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-slate-900/60 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="revision-modal-title" className="text-lg font-bold text-slate-900">
                  Minta Revisi Proyek
                </h2>
                <p className="mt-1 text-sm text-slate-600">{revisionTarget.title}</p>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog revisi"
                onClick={closeRevisionModal}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4">
              <label
                htmlFor="revision-notes-input"
                className="block text-sm font-semibold text-slate-900"
              >
                Catatan Revisi untuk Mahasiswa
              </label>
              <textarea
                ref={revisionTextareaRef}
                id="revision-notes-input"
                rows={4}
                value={revisionNotes}
                onChange={(e) => setRevisionNotes(e.target.value)}
                placeholder="Sebutkan bagian yang perlu diperbaiki (misal: video demo belum menunjukkan alur login, atau lengkapi rumusan masalah)…"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeRevisionModal}
                className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busyId === revisionTarget.id}
                onClick={submitRevision}
                className="min-h-[44px] rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
              >
                Kirim Permintaan Revisi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
