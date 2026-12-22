"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { AdminStatusBanner } from "@/components/admin/AdminStatusBanner";
import type { AdminYearItem } from "@/lib/admin-data";

/**
 * Admin CRUD management view for Academic Year records and active year switch.
 */
export function AdminYearsClient({
  initialYears,
}: {
  initialYears: AdminYearItem[];
}) {
  const router = useRouter();
  const [yearList, setYearList] = useState<AdminYearItem[]>(initialYears);
  const [newYearKode, setNewYearKode] = useState("");
  const [newYearActive, setNewYearActive] = useState(true);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleCreateYear(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/lpm/academic-years", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kode: newYearKode, isActive: newYearActive }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal menambah Tahun Akademik.");
        return;
      }
      setYearList((prev) => [
        { ...data.academicYear, _count: { projects: 0 } },
        ...prev.map((y) =>
          data.academicYear.isActive ? { ...y, isActive: false } : y
        ),
      ]);
      setNewYearKode("");
      setFeedback(`Tahun Akademik ${data.academicYear.kode} berhasil disimpan.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSetActiveYear(id: string) {
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/lpm/academic-years/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: true }),
      });
      if (res.ok) {
        setYearList((prev) =>
          prev.map((y) => ({ ...y, isActive: y.id === id }))
        );
        setFeedback("Tahun Akademik aktif diperbarui.");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteYear(id: string) {
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/lpm/academic-years/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal menghapus Tahun Akademik.");
        return;
      }
      setYearList((prev) => prev.filter((y) => y.id !== id));
      setFeedback("Tahun Akademik dihapus.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">
          Master Tahun Akademik
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Atur tahun akademik yang tersedia dan tentukan tahun akademik aktif
          bawaan saat mahasiswa mengajukan karya.
        </p>
      </header>

      <AdminStatusBanner feedback={feedback} errorMsg={errorMsg} />

      <section className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreateYear}
          className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
        >
          <h2 className="text-lg font-bold text-slate-900">
            Tambah Tahun Akademik
          </h2>
          <div>
            <label
              htmlFor="year-kode"
              className="block text-sm font-semibold text-slate-900"
            >
              Kode Tahun Akademik
            </label>
            <input
              id="year-kode"
              type="text"
              spellCheck={false}
              required
              value={newYearKode}
              onChange={(e) => setNewYearKode(e.target.value)}
              placeholder="Contoh: 2026/2027"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
            />
          </div>
          <label
            htmlFor="year-active"
            className="flex min-h-[44px] items-center gap-2 text-sm text-slate-900"
          >
            <input
              id="year-active"
              type="checkbox"
              checked={newYearActive}
              onChange={(e) => setNewYearActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            <span>Tetapkan sebagai Tahun Akademik Aktif</span>
          </label>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0E4DA4] px-4 text-sm font-semibold text-white hover:bg-[#0A3B80] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Simpan Tahun Akademik</span>
          </button>
        </form>

        <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <h2 className="text-lg font-bold text-slate-900">
            Daftar Tahun Akademik ({yearList.length})
          </h2>
          <ul className="mt-4 divide-y divide-slate-100">
            {yearList.map((y) => (
              <li
                key={y.id}
                className="flex flex-wrap items-center justify-between gap-4 py-3"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {y.kode}{" "}
                    {y.isActive && (
                      <span className="ml-2 rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                        Aktif
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-600">
                    {y._count.projects} proyek
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!y.isActive && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSetActiveYear(y.id)}
                      className="min-h-[44px] rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Jadikan Aktif
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy || y._count.projects > 0}
                    onClick={() => handleDeleteYear(y.id)}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-red-800 hover:bg-red-50 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
