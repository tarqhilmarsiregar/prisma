# PROJECT_TRACKER.md

Project: **PRISMA (Pusat Riset dan Inovasi Mahasiswa)**  
Institution: **STMIK TIME**

## Phase Status

| Step | Scope | Status | Notes |
| :--- | :--- | :--- | :--- |
| Step 1 | Next.js + Prisma + MariaDB (`compose.yaml`) + `.env.example` + `seed.ts` | Done | `showcase-db-1` healthy on port `3307`, `prisma db push` & idempotent `prisma db seed` passed twice, `tsc --noEmit` & `next build` passed |
| Step 2 | Hybrid Auth (`/api/auth/login`, `/api/auth/logout`, `jose`, RBAC middleware) | Done | Verified live: `/login` 200, unauth `/dashboard/*` -> 307 `/login`, `POST /api/auth/login` & `/api/auth/me` 200, cross-role RBAC 307, `POST /api/auth/logout` 200 |
| Step 3 | Public Showcase (`/`) & Project Detail (`/showcase/[slug]`) | Done | Verified live: `/` 200 (stats, spotlight, multi-facet filters), `/showcase/[slug]` 200 (YouTube/Drive iframe embeds & Estafet lineage) |
| Step 4 | Role Dashboards (`/dashboard/mahasiswa`, `/dashboard/dosen`, `/dashboard/lpm`) + CSV Export | Done | Verified `tsc --noEmit`, `eslint .` (0 errors), `next build`, and full live E2E flow; completed multi-skill audit & hardening pass (`DESIGN.md`, a11y skip link, `next/font`, 44px tap targets, URL-synced tabs, edit/delete confirmation modals, shared validation helper) |
| Step 5 | Student Dashboard 5-Menu Redesign (`/dashboard/mahasiswa/*`) + `/talenta/[nim]` + Campus Student Profile Sync | Done | Added `bio`/`linkedinUrl`/`githubUrl` to `User`, synced `/rest/api/mahasiswa/nim/[nim]` on campus login (`namaMahasiswa`, `kodeProgramStudi`, `email`), split `/dashboard/mahasiswa` into responsive 5-menu shell (`Beranda`, `Karya Saya` + `Bukti Terbit` print slip, 3-step `Ajukan Karya` with relaxed draft save, `Bursa Estafet`, `Portofolio Saya`), and added public `/talenta/[nim]` route |
| Step 6 | Admin Dedicated Sidebar Shell (`/dashboard/admin/*`), MariaDB `TEXT` Fix, Homepage & Detail Polish, & GitHub Sync | Done | Replaced `/dashboard/lpm` with modular 5-page `/dashboard/admin/*` shell + admin project verification (`Verifikasi & Terbitkan` / `Minta Revisi`), upgraded Project narrative/URL columns to `@db.Text`, polished `/` (`ProjectCard`, Featured Spotlight, `Bursa Estafet` nav, Kemitraan banner) and `/showcase/[slug]` (stacked formatted narratives, sticky sidebar, clickable `/talenta/[nim]`, conditional Estafet card), verified `6/6` Playwright E2E, and pushed to `origin/main` |

> Riwayat lengkap seluruh revisi dan non-revisi beserta tanggal tersedia di [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md).

## Database & Migrations Log
- `prisma/schema.prisma`: Initialized enums (`AuthSource`, `Role`, `ProjectType`, `ProjectStatus`) and models (`ProgramStudi`, `AcademicYear`, `User`, `Project`, `ProjectMember`) for MySQL/MariaDB.
- `prisma/seed.ts`: Configured idempotent institutional bootstrap seed for `TI` & `SI`, active `2025/2026` academic year, and initial `ADMIN_LPM` account (`lpm.admin`), with dummy projects and dummy users removed.

## Seeded Local Accounts (Development)
- `ADMIN_LPM`: `lpm.admin` / `AdminTime2026!`

## Session Memo (2026-12-16)

### Ringkasan Perubahan
- **Animasi & Smooth Scroll (`motion` 15.0.2 + `lenis` 1.3.30):**
  - `src/components/MotionProvider.tsx` (`MotionConfig reducedMotion="user"` + `ReactLenis root`, dipasang di `src/app/layout.tsx`).
  - `src/components/AnimatedTitle.tsx` (animasi judul per kata saat di-scroll) & `src/components/MotionCard.tsx` (animasi masuk & hover spring card), diterapkan di `src/app/page.tsx`, `src/components/ProjectCard.tsx`, dan `src/app/showcase/[slug]/page.tsx`.
- **Custom Dropdown (`CustomSelect`):**
  - `src/components/CustomSelect.tsx` menggantikan seluruh 19 `<select>` bawaan di `src/components/ShowcaseFilters.tsx`, `src/components/LpmDashboardClient.tsx` (termasuk varian `dark` pada panel CSV), dan `src/components/MahasiswaDashboardClient.tsx` (termasuk `disabled` saat `supervisors` kosong), plus perbaikan reflow mobile `Tahun Akademik`.
  - Laporan audit tersimpan di `anti-slop/audit-001-2026-12-16.md`.
- **Navbar:**
  - Menghapus baris sekunder `user.identifier` di `src/components/Navbar.tsx` (dan prop `identifier` dari `NavbarUser` di `src/app/layout.tsx`) agar ID akun tidak tampil ganda saat JWT kampus tidak mengirim klaim nama.
- **E2E Tests:**
  - `tests/e2e/showcase.spec.ts` ditambah skenario uji `CustomSelect` (desktop & mobile) dan dropdown gelap CSV LPM.

### Catatan Teknis untuk Besok
1. **`next dev` vs `pnpm run test:e2e`:** Bila `npm run dev` sedang berjalan di `d:\showcase`, hentikan dulu atau jalankan `pnpm run build` tepat sebelum `pnpm run test:e2e` agar `.next` tidak bertabrakan antara `next dev` dan `next start`.
2. **Nama Pengguna dari JWT Kampus (`630`):** Saat ini jika JWT `CAMPUS_AUTH_API_URL` tidak mengirim klaim `name` / `fullName` / `full_name` / `nama` / `display_name`, `src/lib/auth.ts` memakai fallback `identifier` (contoh: `630`). Cek respons JWT portal kampus bila ingin nama asli tampil di navbar.
3. **Data Showcase Publik:** Database lokal saat ini memiliki `0` proyek berstatus `PUBLISHED` pada galeri publik; publikasikan minimal 2-4 proyek untuk melihat dan menguji animasi stagger grid `ProjectCard` serta `AnimatedTitle` secara langsung di `/`.
4. **Status Verifikasi Terakhir:** `pnpm run typecheck`, `pnpm run lint` (0 error), `pnpm run build`, dan `pnpm run test:e2e` (4/4 passed) sudah hijau setelah perubahan terakhir.
