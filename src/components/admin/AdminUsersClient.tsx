"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AuthSource, Role } from "@prisma/client";
import { Pencil, Plus, RefreshCw, Search, X } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import { AdminStatusBanner } from "@/components/admin/AdminStatusBanner";
import type { AdminProdiItem, AdminUserItem } from "@/lib/admin-data";

const PAGE_SIZE = 20;

const ROLE_DISPLAY_LABELS: Record<Role, string> = {
  MAHASISWA: "Mahasiswa",
  DOSEN: "Dosen",
  ADMIN_LPM: "Admin",
};

/**
 * Admin user management view with role filter, search, local fallback creation, and portal dosen sync.
 */
export function AdminUsersClient({
  initialUsers,
  prodiList,
}: {
  initialUsers: AdminUserItem[];
  prodiList: AdminProdiItem[];
}) {
  const router = useRouter();
  const [userList, setUserList] = useState<AdminUserItem[]>(initialUsers);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);

  const [newUserIdentifier, setNewUserIdentifier] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserRole, setNewUserRole] = useState<Role>(Role.DOSEN);
  const [newUserAuthSource, setNewUserAuthSource] = useState<AuthSource>(
    AuthSource.LOCAL
  );
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserProdiId, setNewUserProdiId] = useState("");

  const [editingUser, setEditingUser] = useState<AdminUserItem | null>(null);
  const [editUserName, setEditUserName] = useState("");
  const [editUserRole, setEditUserRole] = useState<Role>(Role.DOSEN);
  const [editUserProdiId, setEditUserProdiId] = useState("");
  const [editUserNewPassword, setEditUserNewPassword] = useState("");

  const [showPortalSyncModal, setShowPortalSyncModal] = useState(false);
  const [portalSyncUser, setPortalSyncUser] = useState("");
  const [portalSyncPass, setPortalSyncPass] = useState("");

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!editingUser && !showPortalSyncModal) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setEditingUser(null);
        setShowPortalSyncModal(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editingUser, showPortalSyncModal]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return userList.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.identifier.toLowerCase().includes(q) ||
        (u.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [userList, searchQuery, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/lpm/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: newUserIdentifier,
          name: newUserName,
          email: newUserEmail,
          role: newUserRole,
          authSource: newUserAuthSource,
          password: newUserAuthSource === AuthSource.LOCAL ? newUserPassword : "",
          prodiId: newUserProdiId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal menambah akun pengguna.");
        return;
      }
      setUserList((prev) => [data.user, ...prev]);
      setNewUserIdentifier("");
      setNewUserName("");
      setNewUserEmail("");
      setNewUserPassword("");
      setFeedback(
        `Akun ${data.user.name} (${data.user.identifier}) berhasil ditambahkan.`
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEditUser(e: FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/lpm/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editUserName,
          role: editUserRole,
          prodiId: editUserProdiId || null,
          newPassword: editUserNewPassword.trim() || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal memperbarui pengguna.");
        return;
      }
      setUserList((prev) =>
        prev.map((item) => (item.id === editingUser.id ? data.user : item))
      );
      setEditingUser(null);
      setEditUserNewPassword("");
      setFeedback(`Data pengguna ${data.user.name} berhasil diperbarui.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSyncDosen(credentials?: {
    username: string;
    password: string;
  }) {
    setBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/lpm/sync-dosen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: credentials ? JSON.stringify(credentials) : undefined,
      });
      const data = await res.json();
      if (data.needsPortalAuth) {
        setShowPortalSyncModal(true);
        return;
      }
      if (!res.ok) {
        setErrorMsg(
          data.error ?? "Gagal menyinkronkan data dosen dari portal."
        );
        return;
      }
      setShowPortalSyncModal(false);
      setPortalSyncUser("");
      setPortalSyncPass("");
      if (Array.isArray(data.users)) {
        setUserList(data.users);
      }
      setFeedback(
        `Berhasil menyinkronkan ${data.syncedCount} dosen dari portal STMIK TIME (total dosen aktif: ${data.totalDosen}).`
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">
          Pengguna &amp; Sinkronisasi Dosen
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Kelola akun lokal/fallback, perbarui peran pengguna, dan sinkronkan
          data dosen pembimbing dari portal STMIK TIME.
        </p>
      </header>

      <AdminStatusBanner feedback={feedback} errorMsg={errorMsg} />

      <section className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreateUser}
          className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
        >
          <h2 className="text-lg font-bold text-slate-900">
            Tambah Akun Pengguna / Fallback Lokal
          </h2>
          <div>
            <label
              htmlFor="usr-id"
              className="block text-sm font-semibold text-slate-900"
            >
              NIM / NIDN / Username
            </label>
            <input
              id="usr-id"
              type="text"
              spellCheck={false}
              required
              value={newUserIdentifier}
              onChange={(e) => setNewUserIdentifier(e.target.value)}
              placeholder="Contoh: 0112058802"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
            />
          </div>
          <div>
            <label
              htmlFor="usr-name"
              className="block text-sm font-semibold text-slate-900"
            >
              Nama Lengkap &amp; Gelar
            </label>
            <input
              id="usr-name"
              type="text"
              required
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              placeholder="Contoh: Rina Sari, M.Kom."
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
            />
          </div>
          <div>
            <label
              htmlFor="usr-email"
              className="block text-sm font-semibold text-slate-900"
            >
              Email (Opsional)
            </label>
            <input
              id="usr-email"
              type="email"
              spellCheck={false}
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
              placeholder="email@stmik-time.ac.id"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label
                htmlFor="usr-role"
                className="block text-sm font-semibold text-slate-900"
              >
                Peran
              </label>
              <CustomSelect
                id="usr-role"
                value={newUserRole}
                onChange={(val) => setNewUserRole(val as Role)}
                className="mt-1.5"
                options={[
                  { value: Role.DOSEN, label: "Dosen" },
                  { value: Role.ADMIN_LPM, label: "Admin" },
                  { value: Role.MAHASISWA, label: "Mahasiswa" },
                ]}
              />
            </div>
            <div className="min-w-0">
              <label
                htmlFor="usr-source"
                className="block text-sm font-semibold text-slate-900"
              >
                Sumber Auth
              </label>
              <CustomSelect
                id="usr-source"
                value={newUserAuthSource}
                onChange={(val) => setNewUserAuthSource(val as AuthSource)}
                className="mt-1.5"
                options={[
                  { value: AuthSource.LOCAL, label: "Lokal (Fallback Password)" },
                  { value: AuthSource.CAMPUS_API, label: "Campus JWT API" },
                ]}
              />
            </div>
          </div>
          <div className="min-w-0">
            <label
              htmlFor="usr-prodi"
              className="block text-sm font-semibold text-slate-900"
            >
              Program Studi (Opsional)
            </label>
            <CustomSelect
              id="usr-prodi"
              value={newUserProdiId}
              onChange={setNewUserProdiId}
              className="mt-1.5"
              options={[
                { value: "", label: "Tidak terikat prodi" },
                ...prodiList.map((p) => ({
                  value: p.id,
                  label: `${p.nama} (${p.kode})`,
                })),
              ]}
            />
          </div>
          {newUserAuthSource === AuthSource.LOCAL && (
            <div>
              <label
                htmlFor="usr-pass"
                className="block text-sm font-semibold text-slate-900"
              >
                Kata Sandi Awal (Min. 8 karakter)
              </label>
              <input
                id="usr-pass"
                type="password"
                required
                minLength={8}
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
              />
            </div>
          )}
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0E4DA4] px-4 text-sm font-semibold text-white hover:bg-[#0A3B80] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Simpan Pengguna</span>
          </button>
        </form>

        <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              Daftar Pengguna ({filteredUsers.length})
            </h2>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSyncDosen()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#0A1E47] hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sinkronkan Dosen dari Portal</span>
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-12">
            <div className="relative sm:col-span-7">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Cari pengguna berdasarkan nama atau NIM"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama, NIM, atau NIDN…"
                className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
              />
            </div>

            <div className="sm:col-span-5">
              <label htmlFor="admin-usr-role-filter" className="sr-only">
                Filter peran pengguna
              </label>
              <CustomSelect
                id="admin-usr-role-filter"
                value={roleFilter}
                onChange={(val) => {
                  setRoleFilter(val);
                  setPage(1);
                }}
                options={[
                  { value: "", label: "Semua Peran" },
                  { value: Role.MAHASISWA, label: "Mahasiswa" },
                  { value: Role.DOSEN, label: "Dosen" },
                  { value: Role.ADMIN_LPM, label: "Admin" },
                ]}
              />
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-600">
                  <th className="py-2.5 pr-3">Identitas</th>
                  <th className="py-2.5 pr-3">Peran &amp; Prodi</th>
                  <th className="py-2.5 pr-3">Auth</th>
                  <th className="py-2.5">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p
                        className="font-mono text-xs text-slate-600"
                        translate="no"
                      >
                        {u.identifier}
                      </p>
                    </td>
                    <td className="py-3 pr-3 text-xs">
                      <span className="font-semibold text-slate-900">
                        {ROLE_DISPLAY_LABELS[u.role]}
                      </span>
                      {u.prodi && (
                        <span className="ml-1.5 text-slate-600">
                          ({u.prodi.kode})
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
                        {u.authSource}
                      </span>
                    </td>
                    <td className="py-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingUser(u);
                          setEditUserName(u.name);
                          setEditUserRole(u.role);
                          setEditUserProdiId(u.prodiId ?? "");
                          setEditUserNewPassword("");
                        }}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Navigasi halaman pengguna"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-sm"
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
        </div>
      </section>

      {editingUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-user-title"
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-slate-900/60 p-4"
        >
          <form
            onSubmit={handleSaveEditUser}
            className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-lg"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="edit-user-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Edit Akun Pengguna
                </h2>
                <p
                  className="mt-0.5 font-mono text-xs text-slate-600"
                  translate="no"
                >
                  {editingUser.identifier}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup modal edit pengguna"
                onClick={() => setEditingUser(null)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div>
              <label
                htmlFor="edit-usr-name"
                className="block text-sm font-semibold text-slate-900"
              >
                Nama Lengkap &amp; Gelar
              </label>
              <input
                id="edit-usr-name"
                type="text"
                required
                readOnly={
                  editingUser.authSource === AuthSource.CAMPUS_API &&
                  editingUser.role === Role.MAHASISWA
                }
                disabled={
                  editingUser.authSource === AuthSource.CAMPUS_API &&
                  editingUser.role === Role.MAHASISWA
                }
                value={editUserName}
                onChange={(e) => setEditUserName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20 disabled:bg-slate-100 disabled:text-slate-600"
              />
              {editingUser.authSource === AuthSource.CAMPUS_API &&
                editingUser.role === Role.MAHASISWA && (
                  <p className="mt-1 text-xs text-slate-600">
                    Nama mahasiswa diambil otomatis dari portal kampus dan tidak
                    dapat diubah.
                  </p>
                )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <label
                  htmlFor="edit-usr-role"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Peran
                </label>
                <CustomSelect
                  id="edit-usr-role"
                  value={editUserRole}
                  onChange={(val) => setEditUserRole(val as Role)}
                  className="mt-1.5"
                  options={[
                    { value: Role.DOSEN, label: "Dosen" },
                    { value: Role.ADMIN_LPM, label: "Admin" },
                    { value: Role.MAHASISWA, label: "Mahasiswa" },
                  ]}
                />
              </div>
              <div className="min-w-0">
                <label
                  htmlFor="edit-usr-prodi"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Program Studi
                </label>
                <CustomSelect
                  id="edit-usr-prodi"
                  value={editUserProdiId}
                  onChange={setEditUserProdiId}
                  disabled={
                    editingUser.authSource === AuthSource.CAMPUS_API &&
                    editingUser.role === Role.MAHASISWA &&
                    editingUser.prodiId !== null
                  }
                  className="mt-1.5"
                  options={[
                    { value: "", label: "Tidak terikat prodi" },
                    ...prodiList.map((p) => ({
                      value: p.id,
                      label: `${p.nama} (${p.kode})`,
                    })),
                  ]}
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="edit-usr-pass"
                className="block text-sm font-semibold text-slate-900"
              >
                Reset Kata Sandi Lokal (Opsional)
              </label>
              <input
                id="edit-usr-pass"
                type="password"
                minLength={8}
                value={editUserNewPassword}
                onChange={(e) => setEditUserNewPassword(e.target.value)}
                placeholder="Kosongkan jika tidak mengubah sandi…"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="min-h-[44px] rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] rounded-lg bg-[#0E4DA4] px-4 text-sm font-semibold text-white hover:bg-[#0A3B80] disabled:opacity-60"
              >
                Simpan Pengguna
              </button>
            </div>
          </form>
        </div>
      )}

      {showPortalSyncModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="portal-sync-title"
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-slate-900/60 p-4"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSyncDosen({
                username: portalSyncUser,
                password: portalSyncPass,
              });
            }}
            className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-lg"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="portal-sync-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Sinkronisasi Dosen dari Portal
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Karena Anda masuk via akun lokal, masukkan kredensial portal{" "}
                  <span translate="no">STMIK TIME</span> sekali untuk mengambil
                  daftar dosen dari <span translate="no">/rest/api/dosen</span>.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog sinkronisasi"
                onClick={() => setShowPortalSyncModal(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div>
              <label
                htmlFor="sync-portal-user"
                className="block text-sm font-semibold text-slate-900"
              >
                Username Portal Kampus
              </label>
              <input
                id="sync-portal-user"
                type="text"
                spellCheck={false}
                required
                value={portalSyncUser}
                onChange={(e) => setPortalSyncUser(e.target.value)}
                placeholder="Username portal STMIK TIME"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
              />
            </div>
            <div>
              <label
                htmlFor="sync-portal-pass"
                className="block text-sm font-semibold text-slate-900"
              >
                Kata Sandi Portal Kampus
              </label>
              <input
                id="sync-portal-pass"
                type="password"
                required
                value={portalSyncPass}
                onChange={(e) => setPortalSyncPass(e.target.value)}
                placeholder="Kata sandi tidak disimpan"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPortalSyncModal(false)}
                className="min-h-[44px] rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] rounded-lg bg-[#0E4DA4] px-4 text-sm font-semibold text-white hover:bg-[#0A3B80] disabled:opacity-60"
              >
                {busy ? "Menyinkronkan…" : "Sinkronkan Sekarang"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
