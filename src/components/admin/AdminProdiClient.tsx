"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { AdminStatusBanner } from "@/components/admin/AdminStatusBanner";
import type { AdminProdiItem } from "@/lib/admin-data";

/**
 * Admin CRUD management view for Program Studi master records.
 */
export function AdminProdiClient({
  initialProdi,
}: {
  initialProdi: AdminProdiItem[];
}) {
  const router = useRouter();
  const [prodiList, setProdiList] = useState<AdminProdiItem[]>(initialProdi);
  const [newProdiKode, setNewProdiKode] = useState("");
  const [newProdiNama, setNewProdiNama] = useState("");

  const [editingProdi, setEditingProdi] = useState<AdminProdiItem | null>(null);
  const [editProdiKode, setEditProdiKode] = useState("");
  const [editProdiNama, setEditProdiNama] = useState("");

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!editingProdi) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setEditingProdi(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editingProdi]);

  async function handleCreateProdi(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/lpm/prodi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kode: newProdiKode, nama: newProdiNama }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal menambah Program Studi.");
        return;
      }
      setProdiList((prev) => [
        ...prev,
        { ...data.prodi, _count: { projects: 0, users: 0 } },
      ]);
      setNewProdiKode("");
      setNewProdiNama("");
      setFeedback(`Program Studi ${data.prodi.nama} berhasil ditambahkan.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEditProdi(e: FormEvent) {
    e.preventDefault();
    if (!editingProdi) return;
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/lpm/prodi/${editingProdi.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kode: editProdiKode, nama: editProdiNama }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal memperbarui Program Studi.");
        return;
      }
      setProdiList((prev) =>
        prev.map((item) =>
          item.id === editingProdi.id
            ? { ...item, kode: data.prodi.kode, nama: data.prodi.nama }
            : item
        )
      );
      setEditingProdi(null);
      setFeedback(`Program Studi ${data.prodi.nama} berhasil diperbarui.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteProdi(id: string) {
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/lpm/prodi/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal menghapus Program Studi.");
        return;
      }
      setProdiList((prev) => prev.filter((p) => p.id !== id));
      setFeedback("Program Studi berhasil dihapus.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">
          Master Program Studi
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Kelola daftar program studi STMIK TIME untuk pengelompokan karya dan
          ekspor akreditasi.
        </p>
      </header>

      <AdminStatusBanner feedback={feedback} errorMsg={errorMsg} />

      <section className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreateProdi}
          className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
        >
          <h2 className="text-lg font-bold text-slate-900">
            Tambah Program Studi
          </h2>
          <div>
            <label
              htmlFor="prodi-kode"
              className="block text-sm font-semibold text-slate-900"
            >
              Kode Prodi
            </label>
            <input
              id="prodi-kode"
              type="text"
              spellCheck={false}
              required
              value={newProdiKode}
              onChange={(e) => setNewProdiKode(e.target.value)}
              placeholder="Contoh: TI, SI, BD"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
            />
          </div>
          <div>
            <label
              htmlFor="prodi-nama"
              className="block text-sm font-semibold text-slate-900"
            >
              Nama Program Studi
            </label>
            <input
              id="prodi-nama"
              type="text"
              required
              value={newProdiNama}
              onChange={(e) => setNewProdiNama(e.target.value)}
              placeholder="Contoh: Bisnis Digital"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0E4DA4] px-4 text-sm font-semibold text-white hover:bg-[#0A3B80] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Simpan Program Studi</span>
          </button>
        </form>

        <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <h2 className="text-lg font-bold text-slate-900">
            Daftar Program Studi ({prodiList.length})
          </h2>
          <ul className="mt-4 divide-y divide-slate-100">
            {prodiList.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
                <div>
                  <p className="font-semibold text-slate-900">
                    {p.nama} ({p.kode})
                  </p>
                  <p className="text-xs text-slate-600">
                    {p._count.projects} proyek • {p._count.users} pengguna
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setEditingProdi(p);
                      setEditProdiKode(p.kode);
                      setEditProdiNama(p.nama);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy || p._count.projects > 0}
                    onClick={() => handleDeleteProdi(p.id)}
                    title={
                      p._count.projects > 0
                        ? "Tidak dapat dihapus karena masih memiliki proyek"
                        : "Hapus Program Studi"
                    }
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

      {editingProdi && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-prodi-title"
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-slate-900/60 p-4"
        >
          <form
            onSubmit={handleSaveEditProdi}
            className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-lg"
          >
            <div className="flex items-start justify-between gap-4">
              <h2 id="edit-prodi-title" className="text-lg font-bold text-slate-900">
                Edit Program Studi
              </h2>
              <button
                type="button"
                aria-label="Tutup modal edit program studi"
                onClick={() => setEditingProdi(null)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div>
              <label
                htmlFor="edit-prodi-kode"
                className="block text-sm font-semibold text-slate-900"
              >
                Kode Prodi
              </label>
              <input
                id="edit-prodi-kode"
                type="text"
                spellCheck={false}
                required
                value={editProdiKode}
                onChange={(e) => setEditProdiKode(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
              />
            </div>
            <div>
              <label
                htmlFor="edit-prodi-nama"
                className="block text-sm font-semibold text-slate-900"
              >
                Nama Program Studi
              </label>
              <input
                id="edit-prodi-nama"
                type="text"
                required
                value={editProdiNama}
                onChange={(e) => setEditProdiNama(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProdi(null)}
                className="min-h-[44px] rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] rounded-lg bg-[#0E4DA4] px-4 text-sm font-semibold text-white hover:bg-[#0A3B80] disabled:opacity-60"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
