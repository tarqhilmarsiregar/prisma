"use client";

import { useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProjectStatus, ProjectType } from "@prisma/client";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
  Send,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { CURATED_CATEGORIES, PROJECT_TYPE_LABELS } from "@/lib/labels";
import { toEmbedVideoUrl } from "@/lib/media";
import { CustomSelect } from "@/components/CustomSelect";

export interface WizardProjectInitial {
  id: string;
  title: string;
  tagline: string;
  problemStatement: string;
  solutionDescription: string;
  type: ProjectType;
  category: string;
  techStack: string[];
  prodiId: string;
  academicYearId: string;
  thumbnailUrl: string;
  demoVideoUrl: string;
  liveAppUrl: string | null;
  repoUrl: string | null;
  status: ProjectStatus;
  supervisorId: string;
  reviewNotes: string | null;
  parentProjectId: string | null;
  members: Array<{
    id: string;
    roleInTeam: string;
    user: { id: string; identifier: string; name: string };
  }>;
}

interface TeammateDraft {
  identifier: string;
  name: string;
  roleInTeam: string;
}

const STEPS = [
  { num: 1, title: "Informasi Akademik" },
  { num: 2, title: "Narasi & Tim" },
  { num: 3, title: "Media & Tautan" },
] as const;

export function AjukanKaryaWizard({
  currentUser,
  initialProject,
  prodiList,
  yearList,
  supervisors,
  studentDirectory,
  estafetParents,
  initialParentId,
}: {
  currentUser: { id: string; identifier: string; name: string; prodiId: string | null };
  initialProject: WizardProjectInitial | null;
  prodiList: Array<{ id: string; kode: string; nama: string }>;
  yearList: Array<{ id: string; kode: string; isActive: boolean }>;
  supervisors: Array<{ id: string; identifier: string; name: string }>;
  studentDirectory: Array<{ id: string; identifier: string; name: string }>;
  estafetParents: Array<{ id: string; slug: string; title: string; academicYearKode: string }>;
  initialParentId?: string;
}) {
  const router = useRouter();
  const activeYear = yearList.find((y) => y.isActive) ?? yearList[0];

  const selfMember = initialProject?.members.find(
    (m) => m.user.id === currentUser.id
  );
  const initialTeammates: TeammateDraft[] = initialProject
    ? initialProject.members
        .filter((m) => m.user.id !== currentUser.id)
        .map((m) => ({
          identifier: m.user.identifier,
          name: m.user.name,
          roleInTeam: m.roleInTeam,
        }))
    : [];

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [editingId, setEditingId] = useState<string | null>(
    initialProject?.id ?? null
  );

  // Step 1
  const [title, setTitle] = useState(initialProject?.title ?? "");
  const [tagline, setTagline] = useState(initialProject?.tagline ?? "");
  const [type, setType] = useState<ProjectType>(
    initialProject?.type ?? ProjectType.SKRIPSI
  );
  const [category, setCategory] = useState<string>(
    initialProject?.category ?? CURATED_CATEGORIES[0]
  );
  const [prodiId, setProdiId] = useState(
    initialProject?.prodiId ?? currentUser.prodiId ?? prodiList[0]?.id ?? ""
  );
  const [academicYearId, setAcademicYearId] = useState(
    initialProject?.academicYearId ?? activeYear?.id ?? ""
  );
  const [supervisorId, setSupervisorId] = useState(
    initialProject?.supervisorId ?? supervisors[0]?.id ?? ""
  );
  const [parentProjectId, setParentProjectId] = useState(
    initialProject?.parentProjectId ?? initialParentId ?? ""
  );

  // Step 2
  const [problemStatement, setProblemStatement] = useState(
    initialProject?.problemStatement ?? ""
  );
  const [solutionDescription, setSolutionDescription] = useState(
    initialProject?.solutionDescription ?? ""
  );
  const [techInput, setTechInput] = useState("");
  const [techStack, setTechStack] = useState<string[]>(
    initialProject?.techStack ?? ["Next.js", "TypeScript"]
  );
  const [creatorRoleInTeam, setCreatorRoleInTeam] = useState(
    selfMember?.roleInTeam ?? "Lead Developer"
  );
  const [teammates, setTeammates] = useState<TeammateDraft[]>(initialTeammates);
  const [selectedExistingStudentId, setSelectedExistingStudentId] = useState("");
  const [mateNim, setMateNim] = useState("");
  const [mateName, setMateName] = useState("");
  const [mateRole, setMateRole] = useState("Anggota Tim");

  // Step 3
  const [thumbnailUrl, setThumbnailUrl] = useState(
    initialProject?.thumbnailUrl ?? ""
  );
  const [demoVideoUrl, setDemoVideoUrl] = useState(
    initialProject?.demoVideoUrl ?? ""
  );
  const [liveAppUrl, setLiveAppUrl] = useState(
    initialProject?.liveAppUrl ?? ""
  );
  const [repoUrl, setRepoUrl] = useState(initialProject?.repoUrl ?? "");

  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const errorBannerRef = useRef<HTMLDivElement>(null);

  function showError(msg: string, targetStep?: 1 | 2 | 3) {
    if (targetStep) setStep(targetStep);
    setFormError(msg);
    setFormSuccess(null);
    requestAnimationFrame(() => errorBannerRef.current?.focus());
  }

  function handleAddTech() {
    const clean = techInput.trim();
    if (!clean) return;
    if (
      techStack.some((t) => t.toLowerCase() === clean.toLowerCase()) ||
      techStack.length >= 15
    ) {
      setTechInput("");
      return;
    }
    setTechStack((prev) => [...prev, clean]);
    setTechInput("");
  }

  function handleSelectExistingStudent(userId: string) {
    setSelectedExistingStudentId(userId);
    const found = studentDirectory.find((s) => s.id === userId);
    if (found) {
      setMateNim(found.identifier);
      setMateName(found.name);
    }
  }

  function handleAddTeammate() {
    const cleanNim = mateNim.trim();
    const cleanName = mateName.trim();
    const cleanRole = mateRole.trim() || "Anggota Tim";
    if (cleanNim.length < 3 || cleanName.length < 2) {
      showError("Isi NIM (minimal 3 karakter) dan Nama anggota tim.");
      return;
    }
    if (cleanNim === currentUser.identifier) {
      showError("Anda sudah otomatis terdaftar sebagai pengaju utama.");
      return;
    }
    if (teammates.some((t) => t.identifier === cleanNim)) {
      showError("Mahasiswa dengan NIM tersebut sudah ada di tim.");
      return;
    }
    setFormError(null);
    setTeammates((prev) => [
      ...prev,
      { identifier: cleanNim, name: cleanName, roleInTeam: cleanRole },
    ]);
    setSelectedExistingStudentId("");
    setMateNim("");
    setMateName("");
    setMateRole("Anggota Tim");
  }

  async function handleThumbnailUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showError("Ukuran thumbnail maksimal 5 MB.");
      return;
    }
    setUploadingThumb(true);
    setFormError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        showError(data.error ?? "Gagal mengunggah thumbnail.");
        return;
      }
      setThumbnailUrl(data.url);
    } catch {
      showError("Gangguan jaringan saat mengunggah thumbnail.");
    } finally {
      setUploadingThumb(false);
    }
  }

  function validateStep1ForSubmit(): boolean {
    if (title.trim().length < 5) {
      showError("Judul proyek minimal 5 karakter.", 1);
      return false;
    }
    if (tagline.trim().length < 10) {
      showError("Tagline singkat minimal 10 karakter.", 1);
      return false;
    }
    if (!prodiId || !academicYearId || !supervisorId) {
      showError("Lengkapi Program Studi, Tahun Akademik, dan Dosen Pembimbing.", 1);
      return false;
    }
    return true;
  }

  function validateStep2ForSubmit(): boolean {
    if (problemStatement.trim().length < 20) {
      showError("Rumusan masalah minimal 20 karakter.", 2);
      return false;
    }
    if (solutionDescription.trim().length < 20) {
      showError("Solusi & implementasi minimal 20 karakter.", 2);
      return false;
    }
    if (techStack.length === 0) {
      showError("Tambahkan minimal 1 Tech Stack.", 2);
      return false;
    }
    return true;
  }

  function validateStep3ForSubmit(): boolean {
    if (!thumbnailUrl.trim()) {
      showError("Unggah thumbnail proyek sebelum mengirim ke dosen.", 3);
      return false;
    }
    if (!toEmbedVideoUrl(demoVideoUrl.trim())) {
      showError(
        "URL Video Demo wajib berupa tautan YouTube atau Google Drive yang valid.",
        3
      );
      return false;
    }
    return true;
  }

  async function handleSave(submitAction: "DRAFT" | "SUBMIT") {
    setFormError(null);
    setFormSuccess(null);

    if (submitAction === "DRAFT") {
      if (title.trim().length < 3) {
        showError("Isi judul proyek minimal 3 karakter untuk menyimpan draf.", 1);
        return;
      }
      if (!prodiId || !academicYearId || !supervisorId) {
        showError(
          "Pilih Program Studi, Tahun Akademik, dan Dosen Pembimbing terlebih dahulu.",
          1
        );
        return;
      }
    } else {
      if (
        !validateStep1ForSubmit() ||
        !validateStep2ForSubmit() ||
        !validateStep3ForSubmit()
      ) {
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        tagline: tagline.trim(),
        problemStatement: problemStatement.trim(),
        solutionDescription: solutionDescription.trim(),
        type,
        category,
        techStack,
        prodiId,
        academicYearId,
        thumbnailUrl: thumbnailUrl.trim(),
        demoVideoUrl: demoVideoUrl.trim(),
        liveAppUrl: liveAppUrl.trim() || null,
        repoUrl: repoUrl.trim() || null,
        supervisorId,
        parentProjectId: parentProjectId || null,
        creatorRoleInTeam: creatorRoleInTeam.trim() || "Lead Developer",
        members: teammates,
        submitAction,
      };

      const url = editingId ? `/api/projects/${editingId}` : "/api/projects";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        showError(data.error ?? "Gagal menyimpan data proyek.");
        return;
      }

      if (submitAction === "DRAFT") {
        const savedId = data.project?.id as string | undefined;
        if (savedId && !editingId) {
          setEditingId(savedId);
          window.history.replaceState(
            null,
            "",
            `/dashboard/mahasiswa/ajukan?edit=${savedId}`
          );
        }
        setFormSuccess(
          "Draf berhasil disimpan. Anda dapat melanjutkan pengisian atau keluar kapan saja."
        );
        router.refresh();
      } else {
        router.push("/dashboard/mahasiswa/karya?status=PENDING_REVIEW");
        router.refresh();
      }
    } catch {
      showError("Gangguan jaringan saat menyimpan proyek.");
    } finally {
      setSubmitting(false);
    }
  }

  const demoEmbedPreview = demoVideoUrl.trim()
    ? toEmbedVideoUrl(demoVideoUrl.trim())
    : null;

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0E4DA4]">
            {editingId ? "Mode Pembaruan Karya" : "Pengajuan Karya Baru"}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0A1E47]">
            {editingId ? "Lanjutkan Pengisian Karya" : "Ajukan Karya ke PRISMA"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Lengkapi 3 tahapan pengajuan atau simpan sebagai draf kapan saja.
          </p>
        </div>

        <Link
          href="/dashboard/mahasiswa/karya"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Karya Saya</span>
        </Link>
      </section>

      {initialProject?.status === ProjectStatus.REVISION_NEEDED &&
        initialProject.reviewNotes && (
          <div
            role="status"
            className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
          >
            <p className="font-bold">Catatan Revisi dari Dosen Pembimbing:</p>
            <p className="mt-1 whitespace-pre-line">{initialProject.reviewNotes}</p>
          </div>
        )}

      {/* 3-Step Stepper */}
      <nav
        aria-label="Tahapan pengajuan karya"
        className="rounded-xl border border-slate-200 bg-white p-4"
      >
        <ol className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((item) => {
            const isCurrent = step === item.num;
            const isCompleted = step > item.num;
            return (
              <li key={item.num}>
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setStep(item.num);
                  }}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                    isCurrent
                      ? "border-[#0E4DA4] bg-[#0E4DA4]/5 text-[#0A1E47]"
                      : isCompleted
                        ? "border-emerald-300 bg-emerald-50/70 text-emerald-950 hover:bg-emerald-50"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      isCurrent
                        ? "bg-[#0E4DA4] text-white"
                        : isCompleted
                          ? "bg-emerald-700 text-white"
                          : "bg-slate-200 text-slate-800"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      item.num
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Langkah {item.num}
                    </span>
                    <span className="block truncate text-sm font-bold">
                      {item.title}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {formError && (
        <div
          ref={errorBannerRef}
          tabIndex={-1}
          role="alert"
          aria-live="polite"
          className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      {formSuccess && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{formSuccess}</span>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        {step === 1 && (
          <section aria-labelledby="step-1-heading" className="space-y-5">
            <h2 id="step-1-heading" className="text-lg font-bold text-[#0A1E47]">
              Langkah 1: Informasi Akademik
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <label
                  htmlFor="proj-title"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Judul Proyek
                </label>
                <input
                  id="proj-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Sistem Monitoring Kualitas Air Kolam IoT"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="proj-tagline"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Tagline Singkat (1 Kalimat)
                </label>
                <input
                  id="proj-tagline"
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Ringkasan 1 kalimat tentang nilai utama sistem Anda…"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="proj-type"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Jenis Proyek
                </label>
                <CustomSelect
                  id="proj-type"
                  value={type}
                  onChange={(val) => setType(val as ProjectType)}
                  className="mt-1.5"
                  options={(Object.keys(PROJECT_TYPE_LABELS) as ProjectType[]).map(
                    (key) => ({
                      value: key,
                      label: PROJECT_TYPE_LABELS[key],
                    })
                  )}
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="proj-category"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Kategori Domain
                </label>
                <CustomSelect
                  id="proj-category"
                  value={category}
                  onChange={setCategory}
                  className="mt-1.5"
                  options={CURATED_CATEGORIES.map((cat) => ({
                    value: cat,
                    label: cat,
                  }))}
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="proj-prodi"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Program Studi
                </label>
                {currentUser.prodiId ? (
                  <>
                    <input
                      id="proj-prodi"
                      type="text"
                      readOnly
                      disabled
                      aria-readonly="true"
                      value={
                        (() => {
                          const found = prodiList.find((p) => p.id === currentUser.prodiId);
                          return found ? `${found.nama} (${found.kode})` : "Program Studi Akun";
                        })()
                      }
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm font-medium text-slate-700"
                    />
                    <p className="mt-1 text-xs text-slate-600">
                      Mengikuti Program Studi akun mahasiswa Anda dari portal kampus.
                    </p>
                  </>
                ) : (
                  <CustomSelect
                    id="proj-prodi"
                    value={prodiId}
                    onChange={setProdiId}
                    className="mt-1.5"
                    options={prodiList.map((p) => ({
                      value: p.id,
                      label: `${p.nama} (${p.kode})`,
                    }))}
                  />
                )}
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="proj-year"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Tahun Akademik
                </label>
                <CustomSelect
                  id="proj-year"
                  value={academicYearId}
                  onChange={setAcademicYearId}
                  className="mt-1.5"
                  options={yearList.map((y) => ({
                    value: y.id,
                    label: y.isActive ? `${y.kode} (Aktif)` : y.kode,
                  }))}
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="proj-supervisor"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Dosen Pembimbing
                </label>
                <CustomSelect
                  id="proj-supervisor"
                  value={supervisorId}
                  onChange={setSupervisorId}
                  disabled={supervisors.length === 0}
                  placeholder="Belum ada data dosen (hubungi Admin untuk sinkronisasi)"
                  className="mt-1.5"
                  options={supervisors.map((d) => ({
                    value: d.id,
                    label: d.identifier.startsWith("dosen-")
                      ? d.name
                      : `${d.name} (${d.identifier})`,
                  }))}
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="proj-estafet"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Referensi Proyek Estafet (Opsional)
                </label>
                <CustomSelect
                  id="proj-estafet"
                  value={parentProjectId}
                  onChange={setParentProjectId}
                  className="mt-1.5"
                  options={[
                    { value: "", label: "Bukan proyek lanjutan (Karya Baru)" },
                    ...estafetParents
                      .filter((ep) => ep.id !== editingId)
                      .map((ep) => ({
                        value: ep.id,
                        label: `${ep.title} (${ep.academicYearKode})`,
                      })),
                  ]}
                />
              </div>
            </div>
          </section>
        )}

        {step === 2 && (
          <section aria-labelledby="step-2-heading" className="space-y-6">
            <h2 id="step-2-heading" className="text-lg font-bold text-[#0A1E47]">
              Langkah 2: Narasi Akademik &amp; Tim
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="proj-problem"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Rumusan Masalah
                </label>
                <textarea
                  id="proj-problem"
                  rows={5}
                  value={problemStatement}
                  onChange={(e) => setProblemStatement(e.target.value)}
                  placeholder="Jelaskan latar belakang dan masalah yang diselesaikan (minimal 20 karakter untuk kirim)…"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="proj-solution"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Solusi &amp; Implementasi
                </label>
                <textarea
                  id="proj-solution"
                  rows={5}
                  value={solutionDescription}
                  onChange={(e) => setSolutionDescription(e.target.value)}
                  placeholder="Jelaskan arsitektur sistem, metode, dan hasil implementasi (minimal 20 karakter untuk kirim)…"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="tech-input"
                className="block text-sm font-semibold text-slate-900"
              >
                Tech Stack
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                <input
                  id="tech-input"
                  type="text"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTech();
                    }
                  }}
                  placeholder="Ketik teknologi (mis. Laravel, Python, IoT) lalu tekan Tambah…"
                  className="min-h-[44px] min-w-[220px] flex-1 rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
                />
                <button
                  type="button"
                  onClick={handleAddTech}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-slate-50 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-100"
                >
                  Tambah Stack
                </button>
              </div>
              {techStack.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2" translate="no">
                  {techStack.map((tech) => (
                    <li
                      key={tech}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800"
                    >
                      <span>{tech}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setTechStack((prev) => prev.filter((item) => item !== tech))
                        }
                        aria-label={`Hapus ${tech}`}
                        className="rounded p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-bold text-slate-900">
                Tim Pengembang (Otomatis Menyertakan Anda)
              </h3>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="self-role"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Peran Anda ({currentUser.name} / {currentUser.identifier})
                  </label>
                  <input
                    id="self-role"
                    type="text"
                    value={creatorRoleInTeam}
                    onChange={(e) => setCreatorRoleInTeam(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  />
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="pick-student"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Pilih Mahasiswa Terdaftar (Opsional)
                  </label>
                  <CustomSelect
                    id="pick-student"
                    value={selectedExistingStudentId}
                    onChange={handleSelectExistingStudent}
                    className="mt-1"
                    options={[
                      { value: "", label: "Atau ketik NIM & Nama di bawah" },
                      ...studentDirectory.map((s) => ({
                        value: s.id,
                        label: `${s.name} (${s.identifier})`,
                      })),
                    ]}
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-4">
                <div>
                  <label
                    htmlFor="mate-nim"
                    className="block text-xs font-medium text-slate-700"
                  >
                    NIM Anggota
                  </label>
                  <input
                    id="mate-nim"
                    type="text"
                    spellCheck={false}
                    value={mateNim}
                    onChange={(e) => setMateNim(e.target.value)}
                    placeholder="Contoh: 2244091"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="mate-name"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Nama Anggota
                  </label>
                  <input
                    id="mate-name"
                    type="text"
                    value={mateName}
                    onChange={(e) => setMateName(e.target.value)}
                    placeholder="Nama mahasiswa"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="mate-role"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Peran Tim
                  </label>
                  <input
                    id="mate-role"
                    type="text"
                    value={mateRole}
                    onChange={(e) => setMateRole(e.target.value)}
                    placeholder="UI/UX Designer"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={handleAddTeammate}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#0E4DA4] bg-white px-3 text-sm font-semibold text-[#0E4DA4] hover:bg-[#0E4DA4]/5"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Tambah Anggota</span>
                  </button>
                </div>
              </div>

              {teammates.length > 0 && (
                <ul className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                  {teammates.map((mate) => (
                    <li
                      key={mate.identifier}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">
                          {mate.name}
                        </span>{" "}
                        <span className="font-mono text-xs text-slate-600" translate="no">
                          ({mate.identifier})
                        </span>
                        <span className="text-slate-600"> • {mate.roleInTeam}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setTeammates((prev) =>
                            prev.filter((t) => t.identifier !== mate.identifier)
                          )
                        }
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hapus</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {step === 3 && (
          <section aria-labelledby="step-3-heading" className="space-y-6">
            <h2 id="step-3-heading" className="text-lg font-bold text-[#0A1E47]">
              Langkah 3: Media &amp; Tautan Pendukung
            </h2>

            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label
                  htmlFor="thumb-upload"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Thumbnail Aplikasi (PNG/JPEG/WebP, Maks. 5 MB)
                </label>
                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="thumb-upload"
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-100"
                  >
                    {uploadingThumb ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>
                      {uploadingThumb ? "Mengunggah…" : "Pilih Gambar Thumbnail"}
                    </span>
                  </label>
                  <input
                    id="thumb-upload"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleThumbnailUpload}
                    className="sr-only"
                  />
                  {thumbnailUrl && (
                    <span className="text-xs font-semibold text-emerald-700">
                      Thumbnail tersimpan
                    </span>
                  )}
                </div>

                {thumbnailUrl && (
                  <div className="mt-3 aspect-video w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
                    <img
                      src={thumbnailUrl}
                      alt="Pratinjau thumbnail proyek"
                      width={800}
                      height={450}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="proj-video"
                    className="block text-sm font-semibold text-slate-900"
                  >
                    URL Video Demo (YouTube atau Google Drive)
                  </label>
                  <input
                    id="proj-video"
                    type="url"
                    spellCheck={false}
                    value={demoVideoUrl}
                    onChange={(e) => setDemoVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=… atau https://drive.google.com/file/d/…/view"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
                  />
                  {demoVideoUrl.trim() && (
                    <p
                      className={`mt-1 text-xs font-medium ${
                        demoEmbedPreview ? "text-emerald-700" : "text-red-700"
                      }`}
                    >
                      {demoEmbedPreview
                        ? `Format terdeteksi: ${demoEmbedPreview.provider}`
                        : "Gunakan tautan YouTube (youtube.com / youtu.be) atau Google Drive (drive.google.com/file/d/...)."}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="proj-live"
                    className="block text-sm font-semibold text-slate-900"
                  >
                    URL Aplikasi Live (Opsional)
                  </label>
                  <input
                    id="proj-live"
                    type="url"
                    spellCheck={false}
                    value={liveAppUrl}
                    onChange={(e) => setLiveAppUrl(e.target.value)}
                    placeholder="https://app-karya.example.com"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="proj-repo"
                    className="block text-sm font-semibold text-slate-900"
                  >
                    URL Repositori GitHub / GitLab (Opsional)
                  </label>
                  <input
                    id="proj-repo"
                    type="url"
                    spellCheck={false}
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="https://github.com/username/repo"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Footer Controls */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
          <div className="flex flex-wrap items-center gap-2.5">
            {step > 1 && (
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setStep((prev) => (prev === 3 ? 2 : 1));
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>
            )}

            <button
              type="button"
              disabled={submitting || uploadingThumb}
              onClick={() => handleSave("DRAFT")}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Simpan sebagai Draf</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {step < 3 ? (
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setStep((prev) => (prev === 1 ? 2 : 3));
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0A1E47] px-5 text-sm font-semibold text-white hover:bg-[#0E4DA4]"
              >
                <span>Lanjut ke Langkah {step + 1}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting || uploadingThumb}
                onClick={() => handleSave("SUBMIT")}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0E4DA4] px-5 text-sm font-semibold text-white hover:bg-[#0A3B80] disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Kirim ke Dosen</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
