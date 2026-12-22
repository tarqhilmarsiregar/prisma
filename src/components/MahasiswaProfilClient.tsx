"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Save,
} from "lucide-react";

export function MahasiswaProfilClient({
  user,
}: {
  user: {
    identifier: string;
    name: string;
    prodiLabel: string;
    bio: string;
    linkedinUrl: string;
    githubUrl: string;
  };
}) {
  const [bio, setBio] = useState(user.bio);
  const [linkedinUrl, setLinkedinUrl] = useState(user.linkedinUrl);
  const [githubUrl, setGithubUrl] = useState(user.githubUrl);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const publicPath = `/talenta/${encodeURIComponent(user.identifier)}`;

  async function handleCopyPortfolioUrl() {
    const fullUrl = `${window.location.origin}${publicPath}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setErrorMsg(`Gagal menyalin otomatis. Salin tautan: ${fullUrl}`);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/mahasiswa/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bio: bio.trim() || null,
          linkedinUrl: linkedinUrl.trim() || null,
          githubUrl: githubUrl.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal memperbarui profil portofolio.");
        return;
      }
      setBio(data.profile.bio ?? "");
      setLinkedinUrl(data.profile.linkedinUrl ?? "");
      setGithubUrl(data.profile.githubUrl ?? "");
      setSuccessMsg("Profil portofolio berhasil disimpan.");
    } catch {
      setErrorMsg("Gangguan jaringan saat menyimpan profil.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0E4DA4]">
            Identitas &amp; Portofolio Publik
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0A1E47]">
            Portofolio Saya
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Lengkapi bio dan tautan profesional untuk ditampilkan pada halaman
            talenta publik Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyPortfolioUrl}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>Tautan Disalin</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Salin URL Portofolio</span>
              </>
            )}
          </button>

          <Link
            href={publicPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0A1E47] px-4 text-sm font-semibold text-white hover:bg-[#0E4DA4]"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span>Buka /talenta/{user.identifier}</span>
          </Link>
        </div>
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

      {successMsg && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Data Akademik (Sumber Portal Kampus)
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Data di bawah disinkronkan langsung dari portal kampus (<code className="font-mono">namaMahasiswa</code>, NIM, dan Prodi) dan terkunci agar tidak dapat diubah.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="prof-name"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Nama Lengkap (Terkunci)
              </label>
              <input
                id="prof-name"
                type="text"
                readOnly
                disabled
                aria-readonly="true"
                value={user.name}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm font-medium text-slate-700"
              />
            </div>

            <div>
              <label
                htmlFor="prof-nim"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                NIM (Terkunci)
              </label>
              <input
                id="prof-nim"
                type="text"
                readOnly
                disabled
                aria-readonly="true"
                value={user.identifier}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-200 bg-slate-100 px-3 font-mono text-sm font-medium text-slate-700"
              />
            </div>

            <div>
              <label
                htmlFor="prof-prodi"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Program Studi (Terkunci)
              </label>
              <input
                id="prof-prodi"
                type="text"
                readOnly
                disabled
                aria-readonly="true"
                value={user.prodiLabel}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm font-medium text-slate-700"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 border-t border-slate-200 pt-6">
          <h2 className="text-base font-bold text-slate-900">
            Informasi Portofolio Publik
          </h2>

          <div>
            <label
              htmlFor="prof-bio"
              className="block text-sm font-semibold text-slate-900"
            >
              Bio Singkat &amp; Minat Keahlian
            </label>
            <textarea
              id="prof-bio"
              rows={4}
              maxLength={1000}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Ceritakan fokus riset, minat rekayasa perangkat lunak, atau keahlian teknis Anda…"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
            />
            <p className="mt-1 text-right text-xs tabular-nums text-slate-500">
              {bio.length}/1000 karakter
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prof-linkedin"
                className="block text-sm font-semibold text-slate-900"
              >
                URL Profil LinkedIn (Opsional)
              </label>
              <input
                id="prof-linkedin"
                type="url"
                spellCheck={false}
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://www.linkedin.com/in/username…"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
              />
            </div>

            <div>
              <label
                htmlFor="prof-github"
                className="block text-sm font-semibold text-slate-900"
              >
                URL Profil GitHub (Opsional)
              </label>
              <input
                id="prof-github"
                type="url"
                spellCheck={false}
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username…"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0E4DA4] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0A3B80] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{saving ? "Menyimpan…" : "Simpan Perubahan Profil"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
