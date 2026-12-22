# Log Pengembangan PRISMA (STMIK TIME Medan)

Dokumen ini mencatat seluruh riwayat pekerjaan pada proyek **PRISMA (Pusat Riset dan Inovasi Mahasiswa)** STMIK TIME Medan secara kronologis, baik **pekerjaan baru / non-revisi (`[Non-Revisi]`)** maupun **perbaikan / penyempurnaan (`[Revisi]`)**, beserta tanggal dan file terkait.

---

## Ringkasan Garis Waktu

| Tanggal | Fokus Utama | Kategori |
| :--- | :--- | :--- |
| **2026-12-15** | Perencanaan arsitektur & scaffold Next.js 15 + Tailwind CSS v4 | Non-Revisi |
| **2026-12-16** | Database MariaDB/Prisma, Auth Hybrid, Dashboard awal, `motion` + `lenis`, `CustomSelect`, & pembersihan Navbar | Non-Revisi & Revisi |
| **2026-12-19** | Pembersihan Login, Student Dashboard 5-Menu + `/talenta/[nim]`, sinkronisasi Profil/Prodi Kampus, Audit Keamanan/UX, Admin Dedicated Sidebar Shell, & penyegaran Hero/Filter | Non-Revisi & Revisi |
| **2026-12-21** | Perbaikan error simpan proyek (`VARCHAR(191)` -> `TEXT` & validasi email tim) + fitur Verifikasi & Revisi Karya oleh Admin | Revisi & Non-Revisi |
| **2026-12-22** | Polish Homepage & `ProjectCard`, Polish `/showcase/[slug]`, perbaikan navigasi `AdminShell`, dokumentasi log, & push GitHub (`main`) | Revisi & Non-Revisi |

---

## 2026-12-15

### 1. `[Non-Revisi]` Perencanaan Sistem & Inisialisasi Proyek
- Menyusun rancangan arsitektur dan rencana implementasi bertahap pada [plan.txt](plan.txt).
- Menyiapkan konfigurasi dasar proyek Next.js 15 (App Router, TypeScript), Tailwind CSS v4, pnpm workspace, dan aturan ESLint:
  - [package.json](package.json), [pnpm-workspace.yaml](pnpm-workspace.yaml)
  - [next.config.ts](next.config.ts), [tsconfig.json](tsconfig.json), [eslint.config.mjs](eslint.config.mjs), [postcss.config.mjs](postcss.config.mjs)

---

## 2026-12-16

### 1. `[Non-Revisi]` Database MariaDB, Prisma Schema & Seed Institusional
- Menyiapkan service Docker `mariadb:11.4` pada port `3307` ([compose.yaml](compose.yaml)) dan template variabel lingkungan ([.env.example](.env.example)).
- Menyusun model Prisma (`ProgramStudi`, `AcademicYear`, `User`, `Project`, `ProjectMember`) beserta enum `AuthSource`, `Role`, `ProjectType`, dan `ProjectStatus` di [prisma/schema.prisma](prisma/schema.prisma).
- Menyiapkan seed idempoten untuk Program Studi (`TI`, `SI`), Tahun Akademik aktif (`2025/2026`), dan akun lokal awal `ADMIN_LPM` (`lpm.admin`) di [prisma/seed.ts](prisma/seed.ts).

### 2. `[Non-Revisi]` Autentikasi Hybrid, RBAC, Galeri Publik, Upload Media & Kurasi Awal
- Mengimplementasikan autentikasi hybrid `HttpOnly` JWT (`jose`) yang terhubung dengan API portal kampus dan fallback akun lokal `bcryptjs`, serta sinkronisasi daftar dosen kampus ([src/lib/auth.ts](src/lib/auth.ts), [src/lib/campus-dosen.ts](src/lib/campus-dosen.ts), [src/app/api/auth/login/route.ts](src/app/api/auth/login/route.ts), [src/app/api/auth/logout/route.ts](src/app/api/auth/logout/route.ts), [src/app/api/auth/me/route.ts](src/app/api/auth/me/route.ts), [src/app/api/lpm/sync-dosen/route.ts](src/app/api/lpm/sync-dosen/route.ts)).
- Membangun API upload dan penyajian thumbnail lokal aman di `public/uploads/` ([src/app/api/uploads/route.ts](src/app/api/uploads/route.ts), [src/app/api/uploads/[filename]/route.ts](src/app/api/uploads/%5Bfilename%5D/route.ts)), utilitas URL embed YouTube/Google Drive ([src/lib/media.ts](src/lib/media.ts)), label bahasa Indonesia ([src/lib/labels.ts](src/lib/labels.ts)), dashboard kurasi dosen ([src/app/dashboard/dosen/page.tsx](src/app/dashboard/dosen/page.tsx), [src/app/api/dosen/projects/[id]/review/route.ts](src/app/api/dosen/projects/%5Bid%5D/review/route.ts)), dan endpoint master data serta ekspor CSV LAM INFOKOM Kriteria 9 (`/api/lpm/*`).
- Menyiapkan fondasi Playwright E2E ([playwright.config.ts](playwright.config.ts), [tests/e2e/showcase.spec.ts](tests/e2e/showcase.spec.ts)) serta identitas visual kampus ([DESIGN.md](DESIGN.md), [src/app/globals.css](src/app/globals.css), [src/app/icon.png](src/app/icon.png), [public/images/stmik-time-logo.png](public/images/stmik-time-logo.png)).

### 3. `[Non-Revisi]` Animasi Scroll & Smooth Scroll (`motion` + `lenis`)
- Memilih dan memasang **`motion` (`15.0.2`)** + **`lenis` (`1.3.30`)** (menggantikan kebutuhan GSAP agar bundle ringan dan mendukung `prefers-reduced-motion`).
- Membuat [src/components/MotionProvider.tsx](src/components/MotionProvider.tsx), [src/components/AnimatedTitle.tsx](src/components/AnimatedTitle.tsx) (animasi kata per kata saat scroll), dan [src/components/MotionCard.tsx](src/components/MotionCard.tsx) (animasi masuk dan hover card).

### 4. `[Revisi]` Penggantian Dropdown Bawaan dengan `CustomSelect` Aksesibel
- Mengaudit seluruh elemen `<select>` bawaan browser yang masih tampak standar, lalu mengganti 19 elemen dropdown dengan komponen [src/components/CustomSelect.tsx](src/components/CustomSelect.tsx).
- Mendukung varian `light` dan `dark` (untuk panel ekspor CSV), navigasi keyboard lengkap (`ArrowUp`, `ArrowDown`, `Home`, `End`, `Enter`, `Space`, `Escape`, `Tab`, pencarian ketik cepat), deteksi posisi viewport (`openUpward`), `data-lenis-prevent`, tap target `min-h-[44px]`, serta perbaikan reflow mobile baris filter `Tahun Akademik` di [src/components/ShowcaseFilters.tsx](src/components/ShowcaseFilters.tsx).

### 5. `[Revisi]` Pembersihan Identitas Ganda di Navbar & Memo Sesi
- Menghapus baris sekunder `user.identifier` pada kanan atas [src/components/Navbar.tsx](src/components/Navbar.tsx) (dan prop terkait di [src/app/layout.tsx](src/app/layout.tsx)) agar ID tidak muncul ganda ketika nama JWT belum tersedia.
- Mencatat ringkasan perubahan harian ke bagian **Session Memo (2026-12-16)** pada [PROJECT_TRACKER.md](PROJECT_TRACKER.md).

---

## 2026-12-19

### 1. `[Revisi]` Penyederhanaan Halaman Login & Penanganan Fallback Nama Akun (`630`)
- Menghapus blok teks statis **Hak Akses Peran** di [src/app/login/page.tsx](src/app/login/page.tsx) dan memusatkan panel kiri secara vertikal (`justify-center`), serta menyeragamkan fokus/hover input pada [src/components/LoginForm.tsx](src/components/LoginForm.tsx).
- Mengatasi kemunculan angka ID mentah seperti `630` pada [src/components/Navbar.tsx](src/components/Navbar.tsx) dengan memperbaiki fallback tampilan nama dan menautkannya ke sinkronisasi profil kampus.

### 2. `[Non-Revisi]` Pembangunan Student Dashboard 5-Menu (`/dashboard/mahasiswa/*`) & Portofolio Publik `/talenta/[nim]`
- Menambahkan field portofolio opsional (`bio`, `linkedinUrl`, `githubUrl`) pada model `User` di [prisma/schema.prisma](prisma/schema.prisma) dan melakukan `db:push`.
- Membangun shell khusus mahasiswa tanpa header publik ganda ([src/components/AppShell.tsx](src/components/AppShell.tsx), [src/components/MahasiswaShell.tsx](src/components/MahasiswaShell.tsx), [src/app/dashboard/mahasiswa/layout.tsx](src/app/dashboard/mahasiswa/layout.tsx)) dengan 5 rute terpisah:
  1. **Beranda** (`/dashboard/mahasiswa` — [src/app/dashboard/mahasiswa/page.tsx](src/app/dashboard/mahasiswa/page.tsx)): ringkasan total karya, terverifikasi, perlu revisi, dan alert catatan revisi dosen.
  2. **Karya Saya** (`/dashboard/mahasiswa/karya` — [src/app/dashboard/mahasiswa/karya/page.tsx](src/app/dashboard/mahasiswa/karya/page.tsx), [src/components/MahasiswaKaryaClient.tsx](src/components/MahasiswaKaryaClient.tsx)) beserta **Cetak Bukti Terbit** (`/dashboard/mahasiswa/karya/[id]/bukti` — [src/app/dashboard/mahasiswa/karya/[id]/bukti/page.tsx](src/app/dashboard/mahasiswa/karya/%5Bid%5D/bukti/page.tsx), [src/components/PrintSlipButton.tsx](src/components/PrintSlipButton.tsx)).
  3. **Ajukan Karya** (`/dashboard/mahasiswa/ajukan` — [src/app/dashboard/mahasiswa/ajukan/page.tsx](src/app/dashboard/mahasiswa/ajukan/page.tsx), [src/components/AjukanKaryaWizard.tsx](src/components/AjukanKaryaWizard.tsx)): stepper 3 langkah untuk mode Create, Edit (`?edit=[id]`), dan Estafet (`?parentId=[id]`).
  4. **Bursa Estafet** (`/dashboard/mahasiswa/estafet` — [src/app/dashboard/mahasiswa/estafet/page.tsx](src/app/dashboard/mahasiswa/estafet/page.tsx)).
  5. **Portofolio Saya** (`/dashboard/mahasiswa/profil` — [src/app/dashboard/mahasiswa/profil/page.tsx](src/app/dashboard/mahasiswa/profil/page.tsx), [src/components/MahasiswaProfilClient.tsx](src/components/MahasiswaProfilClient.tsx), [src/app/api/mahasiswa/profile/route.ts](src/app/api/mahasiswa/profile/route.ts)) dan halaman publik `/talenta/[nim]` ([src/app/talenta/[nim]/page.tsx](src/app/talenta/%5Bnim%5D/page.tsx)).
- Menghapus komponen monolitik lama `MahasiswaDashboardClient.tsx`.

### 3. `[Revisi]` Pelonggaran Simpan Draf, Sinkronisasi `namaMahasiswa`, & Penguncian Program Studi (`TI`/`SI`)
- Melonggarkan tombol **"Simpan sebagai Draf"** di [src/lib/project-payload.ts](src/lib/project-payload.ts) agar progres Step 1/2 dapat disimpan sebelum media Step 3 diunggah, sambil mempertahankan batas upload thumbnail **5 MB** di [src/app/api/uploads/route.ts](src/app/api/uploads/route.ts).
- Menghubungkan endpoint portal mahasiswa `/rest/api/mahasiswa/nim/{nim}` pada saat login ([src/lib/auth.ts](src/lib/auth.ts)) dan saat memuat layout mahasiswa:
  - Mengisi dan mengunci nama lengkap dari `namaMahasiswa` agar tidak dapat diubah oleh mahasiswa maupun Admin.
  - Memetakan `kodeProgramStudi` secara terpusat melalui `resolveOrEnsureProdiId` (`TI` -> **Teknik Informatika**, `SI` -> **Sistem Informasi**).
  - Menambahkan `resolveTeammateCampusProfiles` agar tiap anggota tim yang ditambahkan via NIM mengambil `namaMahasiswa` dan Prodi aslinya masing-masing, serta mengunci input Prodi di wizard pengajuan dan form edit akun Admin jika akun sudah terikat Prodi portal kampus.
  - Memigrasikan akun mahasiswa eksisting di database lokal dari ID `630` ke NIM `2244090` (`TARQ HILMAR SIREGAR`, Prodi `TI`).

### 4. `[Revisi]` Audit Menyeluruh Keamanan, UX, & Kebersihan Kode (9 Temuan)
- Menambahkan opsi `CAMPUS_STRICT_JWT_VERIFY` di [src/lib/auth.ts](src/lib/auth.ts) & [.env.example](.env.example), serta rate limiter login gagal (`429`, maks. 10 percobaan per 15 menit) di [src/app/api/auth/login/route.ts](src/app/api/auth/login/route.ts).
- Mengganti tampilan enum status mentah di beranda mahasiswa dengan `PROJECT_STATUS_LABELS`.
- Menambahkan pembersihan file upload lokal yatim (`deleteLocalUploadIfUnused`) saat thumbnail diganti (`PATCH`) atau proyek dihapus (`DELETE`) di [src/app/api/projects/[id]/route.ts](src/app/api/projects/%5Bid%5D/route.ts).
- Menambahkan pagination galeri publik (`PAGE_SIZE = 12`, `?page=N`) di [src/app/page.tsx](src/app/page.tsx).
- Menyeragamkan tombol pada halaman error ke `#0E4DA4` ([src/app/error.tsx](src/app/error.tsx), [src/app/dashboard/error.tsx](src/app/dashboard/error.tsx)), konsistensi input/fokus pada [src/components/DosenDashboardClient.tsx](src/components/DosenDashboardClient.tsx), menghapus folder sementara `anti-slop/`, dan memperluas cakupan E2E di [tests/e2e/showcase.spec.ts](tests/e2e/showcase.spec.ts).

### 5. `[Non-Revisi]` Dashboard Admin (`/dashboard/admin/*`) dengan Dedicated Sidebar Shell (`LPM -> Admin`)
- Mengubah penamaan antarmuka **LPM** menjadi **Admin** tanpa memecah enum database `Role.ADMIN_LPM` maupun rute API internal `/api/lpm/*`.
- Mengarahkan `getDashboardPathForRole("ADMIN_LPM")` ke `/dashboard/admin` ([src/lib/session.ts](src/lib/session.ts)) dan mengalihkan rute lama `/dashboard/lpm` ke `/dashboard/admin/*` ([src/middleware.ts](src/middleware.ts), [src/app/dashboard/lpm/page.tsx](src/app/dashboard/lpm/page.tsx)).
- Membangun shell sidebar responsif [src/components/AdminShell.tsx](src/components/AdminShell.tsx) + [src/app/dashboard/admin/layout.tsx](src/app/dashboard/admin/layout.tsx) serta 5 sub-halaman modular:
  - Ringkasan & Ekspor CSV ([src/app/dashboard/admin/page.tsx](src/app/dashboard/admin/page.tsx), [src/components/admin/AdminOverviewClient.tsx](src/components/admin/AdminOverviewClient.tsx))
  - Tata Kelola Proyek ([src/app/dashboard/admin/proyek/page.tsx](src/app/dashboard/admin/proyek/page.tsx), [src/components/admin/AdminProjectsClient.tsx](src/components/admin/AdminProjectsClient.tsx))
  - Program Studi ([src/app/dashboard/admin/prodi/page.tsx](src/app/dashboard/admin/prodi/page.tsx), [src/components/admin/AdminProdiClient.tsx](src/components/admin/AdminProdiClient.tsx))
  - Tahun Akademik ([src/app/dashboard/admin/tahun/page.tsx](src/app/dashboard/admin/tahun/page.tsx), [src/components/admin/AdminYearsClient.tsx](src/components/admin/AdminYearsClient.tsx))
  - Pengguna & Dosen ([src/app/dashboard/admin/pengguna/page.tsx](src/app/dashboard/admin/pengguna/page.tsx), [src/components/admin/AdminUsersClient.tsx](src/components/admin/AdminUsersClient.tsx))
  - Komponen banner status bersama ([src/components/admin/AdminStatusBanner.tsx](src/components/admin/AdminStatusBanner.tsx)) dan penghapusan komponen monolitik lama `LpmDashboardClient.tsx`.
- `[Revisi]` Menghapus tampilan ID angka `1` (`user.name`) dari top bar dan footer sidebar Admin pada [src/components/AdminShell.tsx](src/components/AdminShell.tsx) serta [src/app/dashboard/admin/layout.tsx](src/app/dashboard/admin/layout.tsx).

### 6. `[Revisi]` Perbaikan Bug Judul Hilang & Penyegaran UI/UX Halaman Utama (`/`)
- Memperbaiki bug di mana `H1` dan `H2` sempat terjebak di `opacity: 0`: memindahkan `useInView` langsung ke elemen `<Tag>` dan langsung menganimasikan `as="h1"` saat mount di [src/components/AnimatedTitle.tsx](src/components/AnimatedTitle.tsx), memakai `viewport={{ once: true, amount: "some" }}` di [src/components/MotionCard.tsx](src/components/MotionCard.tsx), serta menonaktifkan `ReactLenis` pada rute `/dashboard/*` di [src/components/MotionProvider.tsx](src/components/MotionProvider.tsx).
- Menyegarkan layout Hero dan bar filter di [src/app/page.tsx](src/app/page.tsx) serta [src/components/ShowcaseFilters.tsx](src/components/ShowcaseFilters.tsx): kartu alur 3 tahap di kanan Hero, metrik Hero kondisional (agar tidak menampilkan angka `0 | 0 | 0` kosong sebelum karya terbit), CTA empty state `"Ajukan Karya Pertama"`, serta filter utama 1 baris + tombol toggle **"Filter Lainnya"**.

---

## 2026-12-21

### 1. `[Revisi]` Perbaikan Error 500 `"Gagal menyimpan proyek."`
- Mengatasi limit `VARCHAR(191)` di MariaDB yang memicu Prisma error `P2000` saat `tagline` (maks. 280 karakter) atau URL media/demo/live/repo melebihi 191 karakter: mengubah `tagline`, `thumbnailUrl`, `demoVideoUrl`, `liveAppUrl`, dan `repoUrl` menjadi `@db.Text` di [prisma/schema.prisma](prisma/schema.prisma) dan menyinkronkan skema (`pnpm run db:push`).
- Menambahkan pengecekan keunikan email sebelum auto-create akun anggota tim di `syncProjectMembers` ([src/lib/project-payload.ts](src/lib/project-payload.ts)), batas `max(1000)` pada URL media/tautan, serta helper `resolveProjectMutationError` (`P2000`/`P2002`/`P2003` -> respons `400` yang jelas) pada [src/app/api/projects/route.ts](src/app/api/projects/route.ts) dan [src/app/api/projects/[id]/route.ts](src/app/api/projects/%5Bid%5D/route.ts).

### 2. `[Non-Revisi]` Verifikasi & Permintaan Revisi Karya oleh Admin
- Menambahkan kemampuan kurasi dan publikasi karya langsung oleh Admin (selain Dosen Pembimbing) melalui `/dashboard/admin/proyek`.
- Memperluas [src/app/api/lpm/projects/[id]/route.ts](src/app/api/lpm/projects/%5Bid%5D/route.ts) dan [src/lib/admin-data.ts](src/lib/admin-data.ts) untuk menerima perubahan status `"PUBLISHED"`, `"REVISION_NEEDED"` (wajib `reviewNotes` >= 5 karakter), dan `"ARCHIVED"`, serta mencegah proyek `DRAFT` langsung diterbitkan.
- Menambahkan tombol **"Verifikasi & Terbitkan"** dan modal **"Minta Revisi"** pada [src/components/admin/AdminProjectsClient.tsx](src/components/admin/AdminProjectsClient.tsx).

---

## 2026-12-22

### 1. `[Revisi]` Polish Halaman Utama (`/`) & `ProjectCard`
- Memperbaiki footer [src/components/ProjectCard.tsx](src/components/ProjectCard.tsx) menjadi 2 baris rapi tanpa terpotong (`[Program Studi] • [Academic Year]` dan `Pembimbing: [Full Name]`) serta indikator **`Lihat Detail →`** (`min-h-[44px]`).
- Membatasi baris tech stack pada kartu menjadi 1 baris konsisten (maksimal 3 badge + `+N`), dan menambahkan pill **`Video Demo`** di pojok kanan atas thumbnail ketika `demoVideoUrl` terisi (diselaraskan pada [src/app/page.tsx](src/app/page.tsx) dan [src/app/talenta/[nim]/page.tsx](src/app/talenta/%5Bnim%5D/page.tsx)).
- Menambahkan kartu horizontal **"Karya Unggulan (Featured)"** di atas grid 3 kolom saat tidak ada filter aktif (`!isFiltered`) dan terdapat karya `isFeatured: true`, serta banner **Kemitraan Industri & UMKM** di atas footer pada [src/app/page.tsx](src/app/page.tsx).
- Menambahkan tautan **`Bursa Estafet`** (`/?estafet=true`) pada [src/components/Navbar.tsx](src/components/Navbar.tsx), dan menambahkan [src/components/ResetHomeLink.tsx](src/components/ResetHomeLink.tsx) agar reset filter dari `/?...` ke `/` berjalan bersih.

### 2. `[Revisi]` Polish Halaman Detail Proyek (`/showcase/[slug]`)
- Mengubah kartu **Rumusan Masalah** dan **Solusi & Implementasi** di [src/app/showcase/[slug]/page.tsx](src/app/showcase/%5Bslug%5D/page.tsx) dari grid 2 kolom menjadi tumpukan vertikal (`space-y-6`) dengan helper formatting pure-React (`stripRedundantHeading`, `renderInlineBold`, `renderNumberedContent`, `NarrativeContent`).
- Menampilkan tombol eksternal **"Buka Aplikasi (Live)"** dan **"Repositori Kode"** di dalam kartu **Validasi Akademik**.
- Membuat sidebar kanan sticky di desktop (`lg:sticky lg:top-6 lg:self-start`), menjadikan nama setiap anggota tim di **Tim Pengembang** tautan klik ke `/talenta/[identifier]`, dan menyembunyikan kartu **Silsilah Estafet Proyek** sepenuhnya bila proyek tidak memiliki relasi induk/lanjutan serta `isOpenForEstafet === false` (serta CTA **"Ajukan Estafet v2.0"** saat `isOpenForEstafet === true`).

### 3. `[Revisi]` Perbaikan Reliabilitas Navigasi Sidebar Admin & Pengujian E2E
- Mengatasi race transisi App Router Next.js 15 antar halaman dinamis Admin (terutama `/dashboard/admin/prodi`) dengan memperbarui tautan menu di [src/components/AdminShell.tsx](src/components/AdminShell.tsx) memakai `prefetch={false}` dan `window.location.assign(item.href)` pada klik kiri biasa.
- Menambahkan verifikasi halaman `/showcase/[slug]` ke [tests/e2e/showcase.spec.ts](tests/e2e/showcase.spec.ts).
- Verifikasi akhir: `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`, dan `pnpm run test:e2e` (**6/6 lulus**, `21.1s` pada desktop `1440x900` & mobile `390x844`).

### 4. `[Non-Revisi]` Versioning Git & Dokumentasi Repositori
- Melakukan inisialisasi Git (`git init`), menyusun commit awal `7f25777`, menghubungkan remote `origin` (`https://github.com/tarqhilmarsiregar/prisma.git`), mengganti branch ke `main`, dan push ke GitHub.
- Menambahkan log lengkap pengembangan ini di [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) dan memperbarui ringkasan fase di [PROJECT_TRACKER.md](PROJECT_TRACKER.md).
